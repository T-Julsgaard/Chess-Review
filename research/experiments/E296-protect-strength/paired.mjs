import assert from 'node:assert/strict';
import {avg} from '../E293-strength-performance/strength.mjs';
export const rate=(a,f)=>avg(a,x=>Number(f(x)));

// One contrast per independent player. Shared family includes four
// performance contrasts and the two under-800 strength contrasts.
export function interval(values){
  if(!values.length)return null;
  assert(values.every(Number.isFinite));
  const draws=new Float64Array(20000),n=values.length;
  let seed=296;
  for(let i=0;i<draws.length;i++){
    let sum=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=values[Math.floor(seed/4294967296*n)];
    }
    draws[i]=sum/n;
  }
  draws.sort();
  const k=Math.floor(draws.length*.025/6);
  return {players:n,gain:avg(values,x=>x),lower:draws[k],upper:draws[draws.length-1-k]};
}
