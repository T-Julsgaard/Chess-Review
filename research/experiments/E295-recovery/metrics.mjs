import assert from 'node:assert/strict';
import {avg,strength} from '../E293-strength-performance/strength.mjs';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {separation,eventPair} from '../E294-decisive-mistakes/metrics.mjs';
import {flag} from '../E288-performance-tails/measure.mjs';
import {interval,rate} from './paired.mjs';
import {history} from './history.mjs';
import {severity} from './mates.mjs';

const eps=1e-12;
const methods={moves:['moves','adjustedMoves','finalMoves'],peer:['peer','adjustedPeer','finalPeer']};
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

export function population(a,e){
  if(!a.length)return size(a);
  const out={...size(a),win:rate(a,r=>r.outcome===1),issue:avg(a,r=>r.tactics.rate),
    oldChange:avg(a,r=>r[e].adjusted-r[e].quality),newChange:avg(a,r=>r[e].final-r[e].quality),
    changed:a.filter(r=>Math.abs(r[e].final-r[e].quality)>eps).length};
  for(const [k,keys] of Object.entries(methods)){
    const [base]=keys;
    out[k]=keys.map(key=>{
      const v=r=>r[e][key],diff=r=>v(r)-r[e][base];
      assert(a.every(r=>Number.isFinite(v(r))&&v(r)>=0&&v(r)<=1));
      return {mean:avg(a,v),low:a.filter(r=>flag(v(r))===-1).length,
        high:a.filter(r=>flag(v(r))===1).length,
        changes:a.filter(r=>flag(v(r))!==flag(r[e][base])).length,
        abs:avg(a,r=>Math.abs(diff(r))),up20:a.filter(r=>diff(r)>=.2-eps).length,
        down20:a.filter(r=>diff(r)<=-.2+eps).length};
    });
  }
  return out;
}

function early(a,e){
  const out=population(a,e);
  if(!a.length)return out;
  out.short=a.filter(r=>r[e].first.at<10).length;
  out.chance=rate(a,r=>r[e].recovered);
  for(const [k,keys] of Object.entries(methods)){
    for(const [j,key] of keys.entries()){
      const rise=r=>r[e][key]-r[e].prefix[k][j];
      Object.assign(out[k][j],{rise:avg(a,rise),rise20:rate(a,r=>rise(r)>=.2-eps)});
    }
  }
  return out;
}
export function report(groups,e,bands){
  const rows=groups.flat();
  const dropped=rows.filter(r=>r[e].early);
  const detail=f=>early(dropped.filter(r=>f(r[e])),e);
  const out={
    support:Math.min(...rows.map(r=>r[e].effective)),
    strength:strength(groups,e,false),generalStrength:strength(groups.filter(g=>g[0].general),e,false),
    history:history(groups,e,bands),
    all:population(rows,e),strata:group(groups,bands,g=>population(g.flat(),e)),
    sustained:population(rows.filter(r=>r[e].sustained),e),
    restored:population(rows.filter(r=>r[e].recovered&&!r[e].sustained),e),
    early:early(dropped,e),supported:detail(x=>x.first.at>=10&&x.prefix.support>=30),
    earlySustained:detail(x=>!x.recovered&&x.sustained),
    recovered:detail(x=>x.recovered&&!x.sustained),
    secondDrop:detail(x=>x.recovered&&x.sustained),
    offered:population(rows.filter(r=>r.tactics.offered),e),
    missed:population(rows.filter(r=>r.misses.length),e),
    mateGroups:Object.fromEntries([...severity,'none'].map(k=>[k,population(rows.filter(r=>r.worst===k),e)]))
  };
  assert.equal(out.restored.changed??0,0);
  assert.equal(Object.values(out.mateGroups).reduce((sum,x)=>sum+x.games,0),rows.length);
  for(const [key,keys] of Object.entries(methods))out[key]=primary(groups,e,keys,bands);
  return out;
}
