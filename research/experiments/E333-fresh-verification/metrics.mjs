import assert from 'node:assert/strict';
import {report} from '../E331-verification-cost/metrics.mjs';
const selected=k=>k==='ordinary'||k==='decisive';

export function sample(n){
  assert(Number.isSafeInteger(n)&&n>=24);
  return new Set(Array.from({length:24},(_,j)=>Math.floor((j+.5)*n/24)));
}
export function net(rows){
  const players=new Map();
  for(const {index,from,middle,final} of rows){
    const player=Math.floor(index/3);
    const y=selected(final),gain=Number(selected(from)!==y)-Number(selected(middle)!==y);
    players.set(player,(players.get(player)??0)+gain);
  }
  const arr=[...players.values()],n=arr.length;
  assert(n>=2);
  const draws=new Float64Array(5000);
  let seed=333;
  for(let i=0;i<draws.length;i++){
    let sum=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=arr[Math.floor(seed*n/4294967296)];
    }
    draws[i]=sum/n;
  }
  const total=arr.reduce((s,v)=>s+v,0);
  draws.sort();
  return {n,total,mean:total/n,lower:draws[125],upper:draws[4874]};
}
export function compare(rows,gameCount,baseline){
  // The actual experiment deduplicates identical histories. Price each
  // occurrence independently for the hypothetical separate game reviews.
  const table=report(rows.map((r,i)=>({...r,
    proof:r.proof.map(p=>({...p,key:i+'-'+p.key}))})),gameCount,baseline);
  const all=net(rows),under=net(rows.filter(r=>r.under));
  assert.equal(all.total,table.all.wide.net);
  assert.equal(under.total,table.under.wide.net);
  const detailChanges=rows.filter(r=>r.detailChanged).length;
  return {...table,primary:{all,under,detailChanges,
    pass:table.checks.wide.pass&&all.lower>0&&under.lower>0}};
}
