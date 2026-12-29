import assert from 'node:assert/strict';
import {mean,ratingStats} from '../E282-rating-models/metrics.mjs';
import {flag} from '../E288-performance-tails/measure.mjs';
const eps=1e-12;
const count=(rows,fn)=>rows.filter(fn).length;
const sides=groups=>groups.flatMap(p=>p.rows);
const avg=(rows,f)=>mean(rows.map(f));
const rate=(rows,f)=>count(rows,f)/rows.length;
const engines=['sf19','sf18'];

export function interval(groups,stat){
  if(!groups.length)return null;
  let seed=289;
  const n=groups.length,bag=new Array(n),draws=new Float64Array(10000);
  for(let i=0;i<draws.length;i++){
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      bag[j]=groups[Math.floor(n*seed/4294967296)];
    }
    draws[i]=stat(bag);
  }
  draws.sort();
  const bounds=k=>{
    const i=Math.floor(draws.length*.025/k);
    return [draws[i],draws[draws.length-1-i]];
  };
  return {n,gain:stat(groups),original9:bounds(9),expanded11:bounds(11)};
}
function threshold(ci,n,target){
  if(!ci||ci.n<n)return 'unresolved';
  if(ci.gain+eps<target||ci.expanded11[0]<=0)return 'fail';
  return 'pass';
}
function strength(pairs,ordinary,e){
  function describe(groups){
    const rows=sides(groups),stats={};
    if(!groups.length)return {units:0};
    for(const k of ['shipped','strength','first','extra','plain','firstPlain','extraPlain']){
      const value=r=>r[e][k];
      const {mae,bias,p90}=ratingStats(rows,value);
      stats[k]={mae,bias,p90,above300:count(rows,r=>Math.abs(value(r)-r.rating)>300),
        meanChange:avg(rows,r=>value(r)-r[e][k.endsWith('Plain')?'plain':'strength'])};
    }
    return {units:groups.length,sides:rows.length,meanRating:avg(rows,r=>r.rating),
      meanRisk:avg(rows,r=>r.risk),meanExtraRisk:avg(rows,r=>r.extraRisk),stats};
  }
  const strata={ordinary:describe(ordinary)};
  for(const band of ['below800','lower','middle','strong','upper']){
    strata[band]=describe(pairs.filter(g=>g.band===band));
  }
  const guard=sides(ordinary).filter(r=>r.rating>=1000);
  assert(guard.length);
  const primary=pairs.filter(p=>p.band==='below800');
  const controls={},tests={};
  for(const k of ['first','extra']){
    const ci=interval(primary.map(p=>avg(p.rows,r=>
      Math.abs(r[e].strength-r.rating)-Math.abs(r[e][k]-r.rating))),mean);
    const failures=[],unresolved=[];
    const below=strata.below800.stats;
    if(below){
      if(Math.abs(below[k].bias)>=Math.abs(below.strength.bias))failures.push('bias');
      if(below[k+'Plain'].mae>=below.plain.mae)failures.push('masked');
    }
    for(const [band,g] of Object.entries(strata)){
      if(band!=='ordinary'&&g.units<30){unresolved.push(band);continue}
      const tolerance=band==='ordinary'?10:15;
      if(g.stats[k].mae>g.stats.strength.mae+tolerance+eps)failures.push(band);
    }
    const before=count(guard,r=>r[e].strength<800),after=count(guard,r=>r[e][k]<800);
    if((after-before)/guard.length>.03+eps)failures.push('falseLow');
    const subtract=avg(sides(ordinary),r=>r[e].strength-r[e][k]);
    controls[k]={subtract,mae:Object.fromEntries(Object.keys(strata).map(band=>{
      const list=sides(band==='ordinary'?ordinary:pairs.filter(g=>g.band===band));
      return [band,list.length?avg(list,r=>Math.abs(Math.max(400,r[e].strength-subtract)-r.rating)):null];
    }))};
    tests[k]={ci,primary:threshold(ci,50,50),failures,unresolved,falseLow:{n:guard.length,before,after}};
  }
  return {strata,controls,tests};
}

export function tails(rows,key){
  const high=count(rows,r=>flag(r[key])===1),low=count(rows,r=>flag(r[key])===-1);
  return {n:rows.length,high,low,error:Math.abs(high/rows.length-.2)+Math.abs(low/rows.length-.2)};
}
function calibration(pairs,ordinary,e){
  const subset=pairs.filter(p=>['below800','lower'].includes(p.band));
  function describe(groups){
    const rows=sides(groups).map(r=>r[e]);
    if(!rows.length)return null;
    const out={context:tails(rows,'context'),local:tails(rows,'local'),
      averageRadius:avg(rows,r=>r.radius),minPeers:Math.min(...rows.map(r=>r.peers))};
    const supported=rows.filter(r=>Number.isFinite(r.baseline));
    if(supported.length)out.shipped=tails(supported,'baseline');
    return out;
  }
  const below=describe(subset),general=describe(ordinary);
  const ci=interval(subset.map(p=>p.rows.map(r=>r[e])),bag=>{
    const a=bag.flat();
    return tails(a,'context').error-tails(a,'local').error;
  });
  const failures=[];
  if(general.local.error-general.context.error>.05+eps)failures.push('ordinary');
  const bands=Object.fromEntries(['below800','lower','middle','strong','upper']
    .map(b=>[b,describe(pairs.filter(p=>p.band===b))]));
  return {ci,primary:threshold(ci,70,.03),below,general,bands,failures};
}
export function ordered(groups,e,k){
  if(!groups.length)return {n:0};
  const gap=g=>g.clean[e][k]-g.other[e][k];
  const high=g=>flag(g.clean[e][k])===1,low=g=>flag(g.other[e][k])===-1;
  return {n:groups.length,order:avg(groups,g=>credit(gap(g))),
    separated:count(groups,g=>gap(g)>=.20-eps),reversed:count(groups,g=>gap(g)<=-.20+eps),
    high:count(groups,high),low:count(groups,low),both:count(groups,g=>high(g)&&low(g)),
    highOther:count(groups,g=>flag(g.other[e][k])===1),lowClean:count(groups,g=>flag(g.clean[e][k])===-1)};
}
const credit=value=>Math.abs(value)<=eps?.5:Number(value>0);
export function independent(pairs,e,old,k){
  const separated=pairs.filter(p=>Math.abs(p.rows[0].tactics.rate-p.rows[1].tactics.rate)>=.05-eps);
  const a=separated.map(p=>{
    const [clean,other]=p.rows.slice().sort((x,y)=>x.tactics.rate-y.tactics.rate);
    return {clean,other,outcome:p.outcome,band:p.band};
  }).filter(p=>[p.clean,p.other].every(r=>[k,old].every(key=>Number.isFinite(r[e][key]))));
  const ci=interval(a.map(p=>credit(p.clean[e][k]-p.other[e][k])-credit(p.clean[e][old]-p.other[e][old])),mean);
  const current=ordered(a,e,old),proposed=ordered(a,e,k);
  let primary=threshold(ci,50,.05);
  if(primary==='pass'&&proposed.order<.65-eps)primary='fail';
  const byOutcome={};
  for(const [key,value] of [['loss',0],['draw',.5],['win',1]]){
    const x=a.filter(p=>p.outcome===value);
    byOutcome[key]={current:ordered(x,e,old),proposed:ordered(x,e,k)};
  }
  return {e,old,k,eligible:separated.length,ci,primary,current,proposed,byOutcome};
}
export function evaluate(groups){
  assert(new Set(groups.map(g=>g.id)).size===groups.length);
  for(const p of groups){
    assert.equal(p.rows.length,2);
    for(const r of p.rows)for(const e of engines){
      const x=r[e];
      assert([x.context,x.moves,x.current,x.local].every(q=>Number.isFinite(q)&&q>=0&&q<=1));
      assert(x.peers>=180);
      if(p.band!=='ordinary')assert(r.tactics.n>0);
    }
  }
  const ordinary=groups.filter(g=>g.band==='ordinary'),pairs=groups.filter(g=>g.band!=='ordinary');
  const events=Object.fromEntries(['n','adverse','drop','missed','taken','available','mate','missedMate','offeredMate']
    .map(k=>[k,sides(pairs).reduce((s,r)=>s+r.tactics[k],0)]));
  const out={ordinary:ordinary.length,pairs:pairs.length,events,
    outcomes:[0,.5,1].map(x=>count(pairs,g=>g.outcome===x)),strength:{},peers:{},independent:[]};
  for(const e of engines){
    out.strength[e]=strength(pairs,ordinary,e);
    const peer=out.peers[e]=calibration(pairs,ordinary,e);
    const local=independent(pairs,e,'context','local');
    if(local.ci&&local.ci.gain<-.05-eps)peer.failures.push('independent');
    out.independent.push(independent(pairs,e,'current','moves'),local);
  }
  out.independent.push(independent(pairs,'sf19','baseline','context'));
  return out;
}
