import assert from 'node:assert/strict';
import {weight} from '../E313-narrow-peers/model.mjs';

export const knots=[0,.01,.04,.16,.36,.64,1];
const width=knots.slice(1).map((v,i)=>v-knots[i]);
const base=width.map(v=>8*v);
const floor=base.map(v=>v*.05);
const lambda=.04;
export function segments(bestAndQuality){
  let total=0;
  const x=width.map(()=>0);
  for(const [b,q] of bestAndQuality){
    assert(q>=0&&q<=100);
    const w=weight(b,.05),u=((100-q)/100)**2;
    total+=w;
    for(let i=0;i<x.length;i++){
      if(u<=knots[i])break;
      x[i]+=w*(u>=knots[i+1]?1:(u-knots[i])/width[i]);
    }
  }
  assert(total>0);
  return x.map(v=>v/total);
}
function dot(x,b){
  let v=0;
  for(let i=0;i<b.length;i++)v+=x[i]*b[i];
  return v;
}
export function quality(x,b=base){
  const max=b.reduce((s,v)=>s+v,0);
  return 100*(1-Math.sqrt(Math.max(0,Math.min(1,dot(x,b)/max))));
}
export function training(rows,excluded){
  const pairs=[];
  for(const p of rows){
    if(p.sample!=='general'||p.pool===excluded||!p.pair)continue;
    const [a,b]=p.pair;
    assert(b.tactics.rate-a.tactics.rate>=.05-1e-12);
    pairs.push(b.segments.map((v,i)=>v-a.segments[i]));
  }
  return pairs;
}
export function fit(pairs){
  assert(pairs.length&&pairs.every(r=>r.length===base.length&&r.every(x=>Number.isFinite(x)&&Math.abs(x)<=1+1e-12)));
  const L=lambda+.25*pairs.reduce((s,x)=>s+dot(x,x),0);
  const momentum=(Math.sqrt(L)-Math.sqrt(lambda))/(Math.sqrt(L)+Math.sqrt(lambda));
  function step(b){
    const g=b.map((v,i)=>lambda*(v-base[i]));
    for(const x of pairs){
      const p=1/(1+Math.exp(dot(x,b)));
      for(let j=0;j<g.length;j++)g[j]-=x[j]*p;
    }
    return b.map((v,i)=>Math.max(floor[i],v-g[i]/L));
  }
  const objective=b=>pairs.reduce((s,x)=>s+Math.log1p(Math.exp(-dot(x,b))),0)+
    .5*lambda*b.reduce((s,v,i)=>s+(v-base[i])**2,0);
  let b=base.slice(),look=b;
  for(let i=1;i<=5000;i++){
    const next=step(look);
    look=next.map((v,k)=>v+momentum*(v-b[k]));
    b=next;
    if(i%10)continue;
    const residual=Math.max(...step(b).map((v,k)=>Math.abs(v-b[k])*L));
    if(residual<1e-7){
      const initial=objective(base),final=objective(b);
      assert(final<=initial+1e-8&&b.every((v,k)=>v>=floor[k]));
      return {b,initial,final,residual,iterations:i,n:pairs.length};
    }
  }
  throw Error('Projected gradient did not converge');
}
