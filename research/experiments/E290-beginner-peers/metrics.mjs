import assert from 'node:assert/strict';
import {mean,ratingStats} from '../E282-rating-models/metrics.mjs';
import {flag} from '../E288-performance-tails/measure.mjs';
import {blend,signals} from './candidate.mjs';
import {lookup,engines} from './peers.mjs';

const sum=a=>a.reduce((s,x)=>s+x,0);
const groups=a=>[...Map.groupBy(a,r=>r.game).values()];
const p90=a=>a.sort((x,y)=>x-y)[Math.ceil(.9*a.length)-1];
const rate=(a,f)=>mean(a.map(r=>Number(f(r))));
const bands={
  ordinary:r=>r.stratum==='ordinary',beginner:r=>r.rating<800,
  lower:r=>r.rating>=800&&r.rating<1000,under1000:r=>r.rating<1000,
  middle:r=>r.rating>=1000&&r.rating<1800,midLow:r=>r.rating>=1000&&r.rating<1400,
  midHigh:r=>r.rating>=1400&&r.rating<1800,upper:r=>r.rating>=1800
};
export function paired(a,delta){
  const blocks=groups(a).map(g=>[sum(g.map(delta)),g.length]);
  let seed=290;
  const samples=new Float64Array(10000);
  for(let i=0;i<samples.length;i++){
    let s=0,n=0;
    for(let j=0;j<blocks.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const [x,m]=blocks[Math.floor(seed/4294967296*blocks.length)];
      s+=x;n+=m;
    }
    samples[i]=s/n;
  }
  samples.sort();
  const k=Math.floor(samples.length*.025/6);
  return {games:blocks.length,sides:a.length,gain:mean(a.map(delta)),
    lower:samples[k],upper:samples[samples.length-1-k]};
}
function strength(rows,key){
  const out=ratingStats(rows,r=>r[key]);
  return {...out,miss300:rate(rows,r=>Math.abs(r[key]-r.rating)>300),
    sub800:rate(rows,r=>r[key]<800),floor:rate(rows,r=>r[key]<=400)};
}
function tails(ranks){
  const a=ranks.filter(Number.isFinite);
  if(!a.length)return {coverage:0};
  const top=rate(a,r=>flag(r)===1),bottom=rate(a,r=>flag(r)===-1);
  return {coverage:a.length/ranks.length,top,bottom,error:Math.abs(top-.2)+Math.abs(bottom-.2)};
}
function peers(a,k){
  const b=a.map(r=>r[k]);
  return {...tails(b.map(r=>r.rank)),crps:mean(b.map(r=>r.crps)),radius:mean(b.map(r=>r.radius)),
    radius90:p90(b.map(r=>r.radius)),effective:mean(b.map(r=>r.effective))};
}
function summary(a,e){
  if(!a.length)return {games:0,sides:0};
  const estimates=Object.fromEntries(['strength','plain','shipped','first','extra','candidate','hidden']
    .map(k=>[k,strength(a,k)]));
  const local=peers(a,'original'),expanded=peers(a,'expanded');
  return {games:groups(a).length,sides:a.length,missing:a.filter(r=>!r.complete).length,...estimates,
    maeGain:estimates.strength.mae-estimates.candidate.mae,
    changed:rate(a,r=>Math.abs(r.candidate-r.strength)>1e-8),
    context:tails(a.map(r=>r.context)),...(e==='sf19'?{published:tails(a.map(r=>r.baseline))}:{}),
    local,expanded,relative:1-expanded.crps/local.crps,radiusGain:1-expanded.radius/local.radius};
}
export function decide(b,ci,added,unchanged){
  const {beginner:a,lower:l,middle:m,under1000:u}=b;
  const moves={
    beginner:ci.beginner.games>=60&&ci.beginner.gain>=30&&ci.beginner.lower>0,
    bias:Math.abs(a.candidate.bias)<Math.abs(a.strength.bias),hidden:a.hidden.mae<a.plain.mae,
    lower:l.maeGain>=0,middle:ci.middle.games>=100&&ci.middle.gain>=0&&ci.middle.lower> -10,
    falseLow:m.candidate.sub800-m.strength.sub800<=.01,
  };
  for(const k of ['ordinary','midLow','midHigh','upper'])moves[k]=b[k].games>=40?b[k].maeGain>=-5:null;
  const peers={
    score:ci.peer.games>=100&&u.relative>=.01&&ci.peer.lower>0,
    coverage:u.expanded.coverage===1&&added>=400,
    radius:a.radiusGain>=.4,lower:l.relative>=-.02,
    tails:u.expanded.error-u.local.error<=.03,unchanged
  };
  const pass=x=>Object.values(x).every(v=>v===true);
  return {moves,peers,movesPass:pass(moves),peersPass:pass(peers)};
}
export function evaluate(rows,db,settings){
  assert(rows.every(r=>r.source==='test')&&groups(rows).every(g=>g.length===2));
  const output={games:groups(rows).length,sides:rows.length,settings};
  for(const e of engines){
    const rank=lookup(db,e);
    let unchanged=0;
    const a=rows.map(r=>{
      const x=r[e],v=blend(signals(r,e),settings[e]);
      assert(Math.abs(v.timed-v.plain)<=100+1e-8);
      const {local:original,expanded}=rank(r.rating,x.quality);
      assert(Math.abs(original.rank-x.local)<1e-10);
      assert.equal(original.radius,x.radius);assert.equal(original.n,x.peers);
      if(r.rating>=1000){assert.deepEqual(original,expanded);unchanged++}
      return {...x,rating:r.rating,stratum:r.stratum,game:r.game,complete:r.complete,
        candidate:v.timed,hidden:v.plain,original,expanded};
    });
    const slices=Object.fromEntries(Object.entries(bands).map(([k,f])=>[k,summary(a.filter(f),e)]));
    const gain=r=>Math.abs(r.strength-r.rating)-Math.abs(r.candidate-r.rating);
    const ci={beginner:paired(a.filter(bands.beginner),gain),middle:paired(a.filter(bands.middle),gain),
      peer:paired(a.filter(bands.under1000),r=>r.original.crps-r.expanded.crps)};
    const gates=decide(slices,ci,db.rows.length-db.original,unchanged===a.length-slices.under1000.sides);
    output[e]={slices,ci,unchanged,gates};
  }
  return output;
}
