import assert from 'node:assert/strict';
import {flag} from '../E288-performance-tails/measure.mjs';
import {interval,avg,range} from './strength.mjs';

export const methods=['current','e284','moves','expanded','peer','fixed','baseline'];
const eps=1e-12;
const rate=(a,f)=>avg(a,x=>Number(f(x)));
export function contrast(group){
  assert(group.length===3);
  let largest=-1,selected;
  for(const [i,j] of [[0,1],[0,2],[1,2]]){
    const a=group[i],b=group[j],d=b.tactics.rate-a.tactics.rate;
    if(Math.abs(d)>largest+eps){
      largest=Math.abs(d);
      selected=d>=0?[a,b]:[b,a];
    }
  }
  return largest>=.05-eps?selected:null;
}
export function compare(pairs,e,key){
  const valid=pairs.filter(p=>p.every(r=>Number.isFinite(r[e][key])));
  if(!valid.length)return {n:0};
  const gap=([a,b])=>a[e][key]-b[e][key];
  const high=([a])=>flag(a[e][key])===1,low=([,b])=>flag(b[e][key])===-1;
  return {n:valid.length,order:avg(valid,p=>Math.abs(gap(p))<=eps?.5:Number(gap(p)>0)),
    separated:rate(valid,p=>gap(p)>=.2-eps),reversed:rate(valid,p=>gap(p)<=-.2+eps),
    high:rate(valid,high),low:rate(valid,low),both:rate(valid,p=>high(p)&&low(p)),
    meanGap:avg(valid,gap)};
}
export function performance(groups,e,primary){
  const pairs=groups.map(contrast).filter(Boolean);
  const out={players:groups.length,eligible:pairs.length,methods:{}};
  if(groups.length){
    const rows=groups.flat();
    out.holdingRating={meanAbsolute:avg(rows,r=>Math.abs(r[e].peer-r[e].fixed)),
      changedTail:rate(rows,r=>flag(r[e].peer)!==flag(r[e].fixed))};
    out.largePerformanceChange=Object.fromEntries(['moves','peer'].map(k=>{
      const wide=groups.filter(g=>range(g.map(r=>r[e][k]))>=.4-eps);
      return [k,{players:wide.length,stableRating:wide.filter(g=>range(g.map(r=>r.rating))<=25).length,
        stableEstimate:wide.filter(g=>range(g.map(r=>r[e].strength))<=100).length}];
    }));
  }
  for(const key of methods){
    const a=groups.filter(g=>g.every(r=>Number.isFinite(r[e][key])));
    if(!a.length)continue;
    out.methods[key]={...compare(pairs,e,key),
      sameOutcome:compare(pairs.filter(([x,y])=>x.outcome===y.outcome),e,key),
      cleanerLost:compare(pairs.filter(([x,y])=>x.outcome<y.outcome),e,key),
      meanRange:avg(a,g=>range(g.map(r=>r[e][key])))};
  }
  if(primary)for(const [before,after] of [['e284','moves'],['expanded','peer']]){
    const gain=([x,y],key)=>Number(x[e][key]-y[e][key]>=.2-eps);
    const ci=interval(pairs.map(p=>gain(p,after)-gain(p,before)));
    const reversedChange=pairs.length?out.methods[after].reversed-out.methods[before].reversed:null;
    out[after]={ci,reversedChange,status:!ci||ci.players<75?'unresolved':
      ci.gain>=.05-eps&&ci.lower>0&&reversedChange<=.03+eps?'pass':'fail'};
  }
  return out;
}
export const lengthBand=n=>n<20?'short':n<40?'medium':'long';
export function tails(a,e,key){
  const x=a.filter(r=>Number.isFinite(r[e][key]));
  if(!x.length)return {n:0};
  const detail=rows=>!rows.length?{n:0}:{n:rows.length,
    tactical:avg(rows,r=>r.tactics.rate),drop:rate(rows,r=>r.tactics.drop>0),
    missedMate:rows.filter(r=>r.tactics.missedMate>0).length,
    offeredMate:rows.filter(r=>r.tactics.offeredMate>0).length,
    mate:rows.filter(r=>r.tactics.mate>0).length,
    lost:rate(rows,r=>r.outcome===0),won:rate(rows,r=>r.outcome===1)};
  const band=k=>x.filter(r=>flag(r[e][key])===k);
  return {n:x.length,high:detail(band(1)),low:detail(band(-1)),middle:detail(band(0))};
}
export function describe(groups,e){
  const rows=groups.flat();
  function slice(a){
    return Object.fromEntries(methods.filter(k=>k!=='baseline'||e==='sf19').map(k=>[k,tails(a,e,k)]));
  }
  const distribution=a=>{
    const support=a.map(r=>r[e].effectivePeers);
    return {n:a.length,minimumPeers:a.length?Math.min(...support):null,all:slice(a),
      byLength:Object.fromEntries(['short','medium','long'].map(k=>[k,slice(a.filter(r=>lengthBand(r.tactics.n)===k))])),
      byResult:Object.fromEntries([0,.5,1].map(k=>[k,slice(a.filter(r=>r.outcome===k))]))};
  };
  return {overall:distribution(rows),byRating:Object.fromEntries(['below','lower','midLow','midHigh','upper']
    .map(k=>[k,distribution(rows.filter(r=>r.band===k))]))};
}
