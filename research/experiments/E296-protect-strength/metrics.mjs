import assert from 'node:assert/strict';
import {avg,range} from '../E293-strength-performance/strength.mjs';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {separation,eventPair} from '../E294-decisive-mistakes/metrics.mjs';
import {population} from '../E295-recovery/metrics.mjs';
import {interval} from './paired.mjs';

const eps=1e-12;
const methods={moves:['moves','adjustedMoves','finalMoves'],peer:['peer','adjustedPeer','finalPeer']};
const group=(a,bands,slice)=>Object.fromEntries(['general',...bands].map(k=>[k,
  slice(a.filter(g=>k==='general'?g[0].general:g[0].start===k))]));
const net=([x,y],key,e)=>{
  const d=x[e][key]-y[e][key];
  return d>=.2-eps?1:d<=-.2+eps?-1:0;
};
export function primary(groups,e,keys,bands){
  const [base,old,next]=keys;
  const pairs=groups.map(contrast).filter(Boolean);
  const evaluate=p=>separation(p,e,[base,next]);
  const all=evaluate(pairs),checks=group(pairs,bands,evaluate);
  const ci=interval(pairs.map(p=>net(p,next,e)-net(p,base,e)));
  const failures=[];
  if(ci){
    assert(Math.abs(ci.gain-all.gain)<eps);
    if(ci.lower<=0)failures.push('interval');
    if(ci.gain<.03-eps)failures.push('gain');
    if(all.reverseChange>.02+eps)failures.push('reverse');
    for(const [k,v] of Object.entries({...checks,all}))if(v.unsafe)failures.push('extremes '+k);
  }
  return {status:all.n<75?'unresolved':failures.length?'fail':'pass',failures,ci,all,checks,
    previous:separation(pairs,e,[base,old]),
    sameOutcome:evaluate(pairs.filter(([x,y])=>x.outcome===y.outcome)),
    realized:evaluate(groups.map(eventPair).filter(Boolean))};
}

const round=x=>Math.round(x/50)*50;
const count=(rows,f)=>rows.filter(f).length;
const limit=n=>n?1-Math.pow(.05,1/n):null;

// Keep denominators explicit. A crossing can still reduce absolute error.
export function cuts(rows,from,to,display=false){
  const values=rows.map(r=>{
    const a=display?round(r[from]):r[from],b=display?round(r[to]):r[to],y=r.rating;
    assert([a,b,y].every(Number.isFinite));
    return {a,b,y,gain:Math.abs(a-y)-Math.abs(b-y)};
  });
  const cut=values.filter(x=>x.b<x.a),risk=values.filter(x=>x.a<=x.y);
  const harmful=count(cut,x=>x.a<=x.y),worse=cut.filter(x=>x.gain<0);
  return {cuts:cut.length,atRisk:risk.length,harmful,
    equal:count(cut,x=>x.a===x.y),crossings:count(cut,x=>x.a>x.y&&x.b<x.y),
    helped:count(cut,x=>x.gain>0),worse:worse.length,
    harmPoints:worse.reduce((s,x)=>s-x.gain,0),maxHarm:Math.max(0,...worse.map(x=>-x.gain)),
    zeroUpperIfAtRisk:harmful?null:limit(risk.length),zeroUpperPerCut:harmful?null:limit(cut.length)};
}
const routes={previous:['base','previous'],guard:['base','protected'],
  sensitivity:['base','sensitivity'],previousPlain:['plain','previousPlain'],hidden:['plain','hidden']};
export function summarize(rows){
  if(!rows.length)return {players:0};
  const err=(x,k)=>Math.abs(x[k]-x.rating);
  const metrics=k=>({bias:avg(rows,x=>x[k]-x.rating),mae:avg(rows,x=>err(x,k)),
    large:count(rows,x=>err(x,k)>=300)});
  const out={players:rows.length,boundMiss:count(rows,x=>x.bound<x.rating),
    base:metrics('base'),plain:metrics('plain')};
  for(const [key,[a,b]] of Object.entries(routes)){
    out[key]={...metrics(b),gain:avg(rows,x=>err(x,a)-err(x,b)),
      ...cuts(rows,a,b),display:cuts(rows,a,b,true)};
  }
  for(const [prior,key] of [['previous','guard'],['previousPlain','hidden']]){
    const [a,b]=routes[prior],[,c]=routes[key];
    out[key].harmAvoided=count(rows,x=>x[a]<=x.rating&&x[b]<x[a]&&x[c]===x[a]);
    out[key].lostHelp=count(rows,x=>err(x,b)<err(x,a)&&x[c]===x[a]);
    assert.equal(out[key].harmAvoided+out[key].harmful,out[prior].harmful);
  }
  return out;
}

export function evaluate(rows,bands){
  const all=summarize(rows),general=summarize(rows.filter(r=>r.general));
  const strata=Object.fromEntries(bands.map(k=>[k,summarize(rows.filter(r=>r.start===k))]));
  const beginners=rows.filter(r=>r.start==='below');
  const ci=interval(beginners.map(x=>Math.abs(x.base-x.rating)-Math.abs(x.protected-x.rating)));
  const failures=[],pending=[];
  for(const key of ['guard','hidden']){
    if(all[key].harmful)failures.push(key+' harmful');
  }
  if(all.guard.cuts<30)failures.push('too few cuts');
  if(beginners.length<50)pending.push('below');
  else{
    if(ci.gain<20||ci.lower<=0)failures.push('gain');
    if(strata.below.hidden.gain<=0)failures.push('no clocks');
  }
  if(!general.players)pending.push('general');
  else if(general.guard.gain<0)failures.push('general');
  for(const k of ['lower','midLow','midHigh']){
    if(strata[k].players<30)pending.push(k);
    else if(strata[k].guard.gain< -5)failures.push(k);
  }
  return {status:failures.length?'fail':pending.length?'unresolved':'pass',failures,pending,ci,all,general,strata};
}
// Descriptive only. Movement alone cannot validate a performance rank.
function responsiveness(groups,e){
  const stable=groups.filter(g=>range(g.map(r=>r.rating))<=25);
  return Object.fromEntries(Object.values(methods).flat().map(k=>{
    const spread=g=>range(g.map(r=>r[e][k]));
    return [k,{players:groups.length,stable:stable.length,
      wide:count(groups,g=>spread(g)>=.4-eps),stableWide:count(stable,g=>spread(g)>=.4-eps),
      average:avg(groups,spread)}];
  }));
}
export function report(groups,e,bands){
  const all=groups.flat();
  const out={support:Math.min(...all.map(r=>r[e].effective)),
    strength:evaluate(groups.map(([r])=>({...r[e].decision,rating:r.rating,start:r.start,general:r.general})),bands),
    all:population(all,e),strata:group(groups,bands,g=>population(g.flat(),e)),
    responsiveness:responsiveness(groups,e),generalResponse:responsiveness(groups.filter(g=>g[0].general),e)};
  for(const [key,keys] of Object.entries(methods))out[key]=primary(groups,e,keys,bands);
  return out;
}
