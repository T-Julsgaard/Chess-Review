import assert from 'node:assert/strict';
import {avg} from '../E293-strength-performance/strength.mjs';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {separation,eventPair} from '../E294-decisive-mistakes/metrics.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {flag} from '../E288-performance-tails/measure.mjs';
import {interval,rate} from './paired.mjs';

const eps=1e-12;
const methods={moves:['moves','recoveryMoves','newMoves'],peer:['peer','recoveryPeer','newPeer']};
const size=a=>({games:a.length,players:new Set(a.map(x=>x.person)).size});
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

export function agreement(a){
  const out=size(a);
  for(const key of Object.values(methods).flat()){
    const diff=r=>Math.abs(r.sf19[key]-r.sf18[key]);
    out[key]={gap:avg(a,diff),wide:a.filter(r=>diff(r)>=.2-eps).length,
      sameFlag:rate(a,r=>flag(r.sf19[key])===flag(r.sf18[key])),
      opposite:a.filter(r=>flag(r.sf19[key])*flag(r.sf18[key])===-1).length};
  }
  return out;
}

export function population(a,e){
  if(!a.length)return size(a);
  const out=size(a);
  const count=f=>a.filter(f).length;
  out.movesCount=Object.fromEntries(Object.keys(a[0][e].counts).map(k=>
    [k,a.reduce((s,r)=>s+r[e].counts[k],0)]));
  out.flatGames=count(r=>r[e].counts.flat>0);
  out.perfect=count(r=>r[e].counts.exact===r[e].counts.decisions);
  out.wins=count(r=>r.outcome===1);out.losses=count(r=>r.outcome===0);
  for(const keys of Object.values(methods)){
    const [base]=keys;
    for(const k of keys){
      const v=r=>r[e][k],d=r=>v(r)-r[e][base];
      assert(a.every(r=>Number.isFinite(v(r))&&v(r)>=0&&v(r)<=1));
      out[k]={mean:avg(a,v),low:count(r=>flag(v(r))===-1),high:count(r=>flag(v(r))===1),
        lowWin:count(r=>r.outcome===1&&flag(v(r))===-1),highLoss:count(r=>r.outcome===0&&flag(v(r))===1),
        changes:count(r=>flag(v(r))!==flag(r[e][base])),abs:avg(a,r=>Math.abs(d(r))),
        up20:count(r=>d(r)>=.2-eps),down20:count(r=>d(r)<=-.2+eps)};
    }
  }
  return out;
}
function shipped(groups){
  const rows=groups.flat().filter(r=>Number.isFinite(r.sf19.baseline));
  const same=r=>display(r.rating)===display(r.sf19.contextRating);
  const complete=groups.filter(g=>g.every(r=>Number.isFinite(r.sf19.baseline)));
  return {games:groups.length*3,supported:rows.length,same:rows.filter(same).length,
    complete:complete.length,allSame:complete.filter(g=>g.every(same)).length,
    unchanged:complete.filter(g=>new Set(g.map(r=>display(r.sf19.contextRating))).size===1).length};
}
export function report(groups,e,bands){
  const a=groups.flat();
  const out={all:population(a,e),strata:group(groups,bands,g=>population(g.flat(),e)),
    support:Math.min(...a.map(r=>r[e].effective)),
    sustained:population(a.filter(r=>r[e].sustained),e),
    flat:population(a.filter(r=>r[e].counts.flat),e),
    noFlat:population(a.filter(r=>!r[e].counts.flat),e)};
  for(const [key,keys] of Object.entries(methods))out[key]=primary(groups,e,keys,bands);
  if(e==='sf19')out.shipped={all:shipped(groups),...group(groups,bands,shipped)};
  return out;
}
