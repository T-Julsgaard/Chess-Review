import assert from 'node:assert/strict';
import {display} from './performance.mjs';

export const headers=[1500,2200,2500,3200];
function range(values){
  const a=values.filter(Number.isFinite).sort((a,b)=>a-b);
  if(!a.length)return {n:0};
  return {n:a.length,min:a[0],median:(a[(a.length-1)>>1]+a[a.length>>1])/2,
    mean:a.reduce((s,x)=>s+x,0)/a.length,max:a.at(-1)};
}
function frequency(rows){
  const sum=k=>rows.reduce((s,r)=>s+Number(r.card[k]),0);
  return {sides:rows.length,decisions:sum('n'),first:sum('first'),ties:sum('ties'),near:sum('near'),
    supported:sum('supported'),exactHigh:sum('exactHigh'),high:sum('high'),mateChanges:sum('mateChanges'),
    worstAbove10:rows.filter(r=>r.card.worst>.1+1e-12).length,
    allFirst:rows.filter(r=>r.card.n&&r.card.first===r.card.n).length};
}
export function cluster(rows){
  const groups=new Map();
  for(const row of rows){
    if(!groups.has(row.id))groups.set(row.id,[]);
    groups.get(row.id).push(row);
  }
  const pairs=[...groups.values()];
  assert(pairs.length&&pairs.every(g=>g.length===2));
  const values=pairs.map(g=>Number(g[0].card.high)+Number(g[1].card.high));
  const draws=new Float64Array(10000);
  let seed=285;
  for(let i=0;i<draws.length;i++){
    let sum=0;
    for(let j=0;j<values.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=values[Math.floor(values.length*seed/4294967296)];
    }
    draws[i]=sum/rows.length;
  }
  draws.sort();
  return {games:values.length,lower:draws[249],upper:draws[9750]};
}
export function fixtureMetrics(rows){
  return {...frequency(rows),distinctHistories:new Set(rows.map(r=>r.history)).size,
    moves:range(rows.map(r=>display(r.moves))),e284:range(rows.map(r=>display(r.e284))),
    headers:Object.fromEntries(headers.map(rating=>{
      const a=rows.map(r=>r.routed[rating]);
      return [rating,{method:a[0].method,values:range(a.map(r=>display(r.value))),
        unchanged:a.filter(r=>display(r.value)===rating).length}];
    }))};
}
export function humanMetrics(rows){
  function response(group,k){
    const sample=group.filter(r=>Number.isFinite(r.before[k]));
    const helped=sample.filter(r=>r.after);
    const delta=r=>display(r.after[k])-display(r.before[k]);
    return {sides:sample.length,exactHeader:sample.filter(r=>display(r.before[k])===r.rating).length,
      sameBucket:sample.filter(r=>display(r.before[k])===display(r.rating)).length,
      interventions:helped.length,wdlFlat:helped.filter(r=>r.wdlFlat).length,
      unchangedRaw:helped.filter(r=>r.before[k]===r.after[k]).length,
      rawDown:helped.filter(r=>r.after[k]<r.before[k]).length,
      roundedAway:helped.filter(r=>r.before[k]!==r.after[k]&&delta(r)===0).length,
      unchanged:helped.filter(r=>delta(r)===0).length,lower:helped.filter(r=>delta(r)<0).length,
      higher:helped.filter(r=>delta(r)>0).length,change:range(helped.map(delta))};
  }
  const subsets={ordinary:r=>r.stratum==='ordinary',low:r=>r.rating<1000,middle:r=>r.rating>=1000&&r.rating<1800,
    strong:r=>r.rating>=1800&&r.rating<2200,upper:r=>r.rating>=2200&&r.rating<2500,
    elite:r=>r.rating>=2500,short:r=>r.card.n<15,all:()=>true};
  return Object.fromEntries(Object.entries(subsets).map(([name,fn])=>{
    const a=rows.filter(fn);
    const all={...frequency(a),moves:response(a,'moves'),context:response(a.filter(r=>r.before.method==='context'),'value'),
      fallback:a.filter(r=>r.before.method==='moves').length};
    if(name==='ordinary')all.interval=cluster(a);
    return [name,all];
  }));
}
export function decision(self,cross,ordinary){
  const failures=[];
  if(self.first!==self.decisions||self.allFirst!==24)failures.push('first');
  if(cross.high<18)failures.push('cross coverage');
  if(cross.high-cross.exactHigh<6)failures.push('increment');
  if(ordinary.high>.05*ordinary.sides)failures.push('selectivity');
  return failures;
}
