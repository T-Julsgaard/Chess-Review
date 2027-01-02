import assert from 'node:assert/strict';
import {each,bands,groups,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {choose,change,analyze,band,sum} from './direction.mjs';

const arms=['plain','pace'],rules=['full','step'],metrics=['gain','harm'];
const fields=arms.flatMap(arm=>rules.flatMap(rule=>metrics.map(metric=>({arm,rule,metric}))));
const vector=()=>new Float64Array(fields.length);

export function intervals(rows,reference,reps=5000){
  assert(Number.isSafeInteger(reps)&&reps>=40);
  let seed=415;
  const batches=each(bands,b=>{
    const people=rows.filter(r=>band(r.y)===b);
    const features=people.map(r=>fields.map(({arm,rule,metric})=>{
      const {gain}=change(r,choose(r,r[arm],rule),true);
      return metric==='gain'?gain:Math.max(0,-gain);
    }));
    const n=people.length;
    assert(n>=2);
    const draws=Array.from({length:reps},vector);
    for(const d of draws){
      for(let j=0;j<n;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const v=features[Math.floor(seed/4294967296*n)];
        for(let k=0;k<v.length;k++)d[k]+=v[k];
      }
    }
    return {n,draws,totals:fields.map((_,j)=>sum(features,v=>v[j]))};
  });
  const t=Math.floor(reps*.025);
  return each(Object.keys(groups),g=>{
    const parts=groups[g].map(k=>batches[k]);
    const n=sum(parts,p=>p.n);
    assert.equal(n,reference[g].n);
    const result=each(arms,()=>each(rules,()=>({})));
    for(const [j,{arm,rule,metric}] of fields.entries()){
      const values=Float64Array.from({length:reps},(_,i)=>sum(parts,p=>p.draws[i][j])/n).sort();
      const mean=sum(parts,p=>p.totals[j])/n;
      near(reference[g].changes[arm][rule][metric],mean);
      result[arm][rule][metric]={mean,lower:values[t],upper:values[reps-t-1]};
    }
    return result;
  });
}

export function report(data,prior){
  assert.equal(data.length,10000);
  const raw=analyze(data,false,prior.raw.groups),grid=analyze(data,true,prior.grid.groups);
  for(const [g,r] of Object.entries(prior.severe)){
    const check=grid.groups[g].changes.pace.full;
    assert.equal(r.worse.count,check.severe);
    assert.equal(r.better.count,check.major);
  }
  const sparse=bands.filter(b=>grid.groups[b].n<100);
  const pass=each(['plain','pace'],arm=>Object.keys(grid.checks[arm]).filter(k=>
    k!=='protect'&&!sparse.length&&[raw,grid].every(s=>{
      const v=s.checks[arm][k];
      return v.retained&&!v.losses.length&&!v.unsafe;
    })));
  return {input:digest(data),raw,grid,sparse,pass,intervals:intervals(data,grid.groups)};
}
