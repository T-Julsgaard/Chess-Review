import assert from 'node:assert/strict';
import {avg,strength} from '../E293-strength-performance/strength.mjs';
import {contrast,compare,lengthBand} from '../E293-strength-performance/performance.mjs';
import {flag} from '../E288-performance-tails/measure.mjs';
import {order} from './blind.mjs';
import {history} from './history.mjs';

const rate=(a,f)=>avg(a,x=>Number(f(x)));
const eps=1e-12;
export const methods=[['moves','adjustedMoves'],['peer','adjustedPeer']];
const events=t=>t.realized+t.offered+t.missed>0;
const players=a=>new Set(a.map(r=>r.person)).size;
const size=a=>({games:a.length,players:players(a)});
export function interval(values){
  if(!values.length)return null;
  assert(values.every(x=>Number.isInteger(x)&&Math.abs(x)<=2));
  return bootstrap(values);
}
function bootstrap(values){
  assert(values.length&&values.every(Number.isFinite));
  let seed=294;
  const n=values.length,draws=new Float64Array(20000);
  for(let i=0;i<draws.length;i++){
    let sum=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=values[Math.floor(seed/4294967296*n)];
    }
    draws[i]=sum/n;
  }
  draws.sort();
  const k=Math.floor(draws.length*.025/4);
  return {players:n,gain:avg(values,x=>x),lower:draws[k],upper:draws[draws.length-1-k]};
}
export function eventPair(group){
  for(const [i,j] of order){
    const a=group[i],b=group[j];
    if(a.outcome!==b.outcome||events(a.tactics)===events(b.tactics))continue;
    return events(a.tactics)?[b,a]:[a,b];
  }
  return null;
}
export function separation(pairs,e,method,primary=false){
  if(!pairs.length)return {n:0,status:'unresolved'};
  const [before,after]=method;
  const summary=key=>{
    const a=compare(pairs,e,key);
    assert.equal(a.n,pairs.length);
    return {...a,net:a.separated-a.reversed,
      cleanerLow:rate(pairs,([r])=>flag(r[e][key])===-1),
      worseHigh:rate(pairs,([,r])=>flag(r[e][key])===1)};
  };
  const old=summary(before),next=summary(after);
  const delta=k=>next[k]-old[k];
  const net=([x,y],key)=>{
    const d=x[e][key]-y[e][key];
    return d>=.2-eps?1:d<=-.2+eps?-1:0;
  };
  const diffs=pairs.map(p=>net(p,after)-net(p,before));
  const result={n:pairs.length,old,next,gain:delta('net'),reverseChange:delta('reversed'),
    better:diffs.filter(x=>x>0).length,worse:diffs.filter(x=>x<0).length,
    unsafe:pairs.length>=30&&(delta('cleanerLow')>.03+eps||delta('worseHigh')>.03+eps)};
  if(primary){
    result.ci=interval(diffs);
    assert(Math.abs(result.ci.gain-result.gain)<eps);
  }
  return result;
}
export function primary(groups,e,method,bands){
  const pairs=groups.map(contrast).filter(Boolean);
  const overall=separation(pairs,e,method,true);
  const byBand=Object.fromEntries(bands.map(b=>[b,separation(pairs.filter(([r])=>r.start===b),e,method)]));
  const failures=[];
  if(overall.n){
    if(overall.gain<.03-eps)failures.push('gain');
    if(overall.ci.lower<=0)failures.push('interval');
    if(overall.reverseChange>.02+eps)failures.push('reverse');
    if(overall.unsafe)failures.push('tails');
    for(const [k,v] of Object.entries(byBand))if(v.unsafe)failures.push('tails '+k);
  }
  return {overall,byBand,status:overall.n<75?'unresolved':failures.length?'fail':'pass',failures,
    sameOutcome:separation(pairs.filter(([x,y])=>x.outcome===y.outcome),e,method),
    observedSameOutcome:separation(groups.map(eventPair).filter(Boolean),e,method)};
}

export function match(a,e){
  const treated=a.filter(r=>r[e].firstDiscounted>=5),controls=a.filter(r=>!r[e].firstDiscounted);
  const used=new Set(),pairs=[];
  for(const x of treated){
    if(used.has(x.person))continue;
    let best=null,score=Infinity;
    for(const y of controls){
      if(used.has(y.person)||y.person===x.person||x.start!==y.start)continue;
      const p=x[e],q=y[e];
      const d=[(x.rating-y.rating)/100,(p.first.at-q.first.at)/5,(p.first.best-q.first.best)/.15,
        (p.first.loss-q.first.loss)/.15,(p.initialLegal-q.initialLegal)/.25].map(Math.abs);
      const sum=d.reduce((v,t)=>v+t,0);
      if(Math.max(...d)<=1+eps&&sum<score){score=sum;best=y}
    }
    if(!best)continue;
    used.add(x.person);used.add(best.person);pairs.push([x,best]);
  }
  assert.equal(used.size,2*pairs.length);
  return {treated:treated.length,controls:controls.length,pairs};
}
function distribution(a,e,[old,next]){
  if(!a.length)return size(a);
  const detail=k=>{
    const low=a.filter(r=>flag(r[e][k])===-1),high=a.filter(r=>flag(r[e][k])===1);
    const counts=b=>({n:b.length,events:b.filter(r=>events(r.tactics)).length,
      offers:b.filter(r=>r.tactics.offered).length,losses:b.filter(r=>r.tactics.realized).length,
      wins:b.filter(r=>r.outcome===1).length,lost:b.filter(r=>!r.outcome).length,
      issueRate:b.length?avg(b,r=>r.tactics.rate):null});
    return {mean:avg(a,r=>r[e][k]),low:counts(low),high:counts(high)};
  };
  const delta=r=>r[e][next]-r[e][old];
  return {...size(a),old:detail(old),next:detail(next),change:avg(a,delta),
    meanAbs:avg(a,r=>Math.abs(delta(r))),up20:a.filter(r=>delta(r)>=.2-eps).length,
    down20:a.filter(r=>delta(r)<=-.2+eps).length,
    changedClass:a.filter(r=>flag(r[e][old])!==flag(r[e][next])).length};
}
function earlySummary(a,e){
  if(!a.length)return size(a);
  const out={...size(a),at:avg(a,r=>r[e].first.at),n:avg(a,r=>r[e].n),
    recovered:rate(a,r=>r[e].recovered),won:rate(a,r=>r.outcome===1),lost:rate(a,r=>!r.outcome),
    tactical:rate(a,r=>r.tactics.events[r[e].first.at-1].adverse),
    observed:rate(a,r=>r.tactics.events[r[e].first.at-1].realized),
    discounted:avg(a,r=>r[e].firstDiscounted),
    changeQuality:avg(a,r=>r[e].adjusted-r[e].quality)};
  for(const [k,next] of methods){
    const prefix=k==='moves'?'prefixMoves':'prefixPeer';
    const adjustedPrefix=k==='moves'?'adjustedPrefixMoves':'adjustedPrefixPeer';
    const gain=(r,key)=>r[e][key]-r[e][key===k?prefix:adjustedPrefix];
    out[k]={prefix:avg(a,r=>r[e][prefix]),adjustedPrefix:avg(a,r=>r[e][adjustedPrefix]),full:avg(a,r=>r[e][k]),adjusted:avg(a,r=>r[e][next]),
      rise:avg(a,r=>gain(r,k)),newRise:avg(a,r=>gain(r,next)),
      rise20:rate(a,r=>gain(r,k)>=.2-eps),newRise20:rate(a,r=>gain(r,next)>=.2-eps),
      high:rate(a,r=>flag(r[e][k])===1),newHigh:rate(a,r=>flag(r[e][next])===1),
      low:rate(a,r=>flag(r[e][k])===-1),newLow:rate(a,r=>flag(r[e][next])===-1)};
  }
  return out;
}
export function report(groups,e,bands){
  const a=groups.flat(),early=a.filter(r=>r[e].early);
  const {pairs,treated,controls}=match(early,e);
  const detail=b=>earlySummary(b,e);
  const byBand=f=>Object.fromEntries(bands.map(k=>[k,f(groups.filter(g=>g[0].start===k))]));
  const out={history:history(groups,e,bands,bootstrap),
    strength:strength(groups,e,false),strengthByBand:byBand(b=>strength(b,e,false)),
    drops:a.filter(r=>r[e].first).length,discounted:a.filter(r=>r[e].discounted).length,
    raised:a.filter(r=>r[e].adjusted>r[e].quality+eps).length,
    peerSupport:Math.min(...a.map(r=>r[e].effective)),early:detail(early),
    shortPrefix:early.filter(r=>r[e].first.at<10).length,
    thinPrefix:early.filter(r=>r[e].prefixSupport<30).length,
    supported:detail(early.filter(r=>r[e].first.at>=10&&r[e].prefixSupport>=30)),
    sustained:detail(early.filter(r=>r[e].firstDiscounted>=5&&!r[e].recovered)),
    earlyByStart:byBand(b=>detail(b.flat().filter(r=>r[e].early))),
    recovered:detail(early.filter(r=>r[e].recovered)),
    byLength:Object.fromEntries(['short','medium','long'].map(k=>[k,detail(early.filter(r=>lengthBand(r[e].n)===k))])),
    matched:{treated,controls,n:pairs.length,exposed:detail(pairs.map(p=>p[0])),control:detail(pairs.map(p=>p[1]))}};
  for(const method of methods){
    const summary=b=>distribution(b,e,method);
    out[method[0]]={...primary(groups,e,method,bands),tails:summary(a),
      byStart:byBand(b=>summary(b.flat())),observed:summary(a.filter(r=>events(r.tactics))),
      mateOffers:summary(a.filter(r=>r.tactics.offered)),missedMates:summary(a.filter(r=>r.tactics.missed)),
      captures:summary(a.filter(r=>r.tactics.realized)),noEvent:summary(a.filter(r=>!events(r.tactics)))};
  }
  return out;
}
