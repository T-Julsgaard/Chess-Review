// Weighted version of the frozen E454 optimizer. Unit weights
// must reproduce every held-player E454 fit before comparison.
import assert from 'node:assert/strict';
import {knots} from '../E454-paired-loss/fit.mjs';
import {eligible} from '../E464-player-pairs/pairs.mjs';
const width=knots.slice(1).map((v,i)=>v-knots[i]);
const base=width.map(v=>8*v);
const floor=base.map(v=>v*.05);
const lambda=.04;
function dot(x,b){
  let v=0;
  for(let i=0;i<b.length;i++)v+=x[i]*b[i];
  return v;
}

export function prepare(rows,excluded,selected){
  const pairs=[],weights=[];
  let players=0;
  for(const p of rows){
    if(p.sample!=='general'||p.pool===excluded||!p.pair)continue;
    const set=selected?[p.pair]:eligible(p.games).pairs;
    assert(set.length);
    for(const [a,b] of set){
      assert(b.tactics.rate-a.tactics.rate>=.05-1e-12);
      pairs.push(b.segments.map((v,i)=>v-a.segments[i]));
      weights.push(1/set.length);
    }
    players++;
  }
  assert(Math.abs(weights.reduce((s,w)=>s+w,0)-players)<1e-8);
  return {players,pairs,weights};
}
export function fit({pairs,weights}){
  assert(weights.length===pairs.length&&weights.every(w=>Number.isFinite(w)&&w>0));
  assert(pairs.length&&pairs.every(r=>r.length===base.length&&r.every(x=>Number.isFinite(x)&&Math.abs(x)<=1+1e-12)));
  const L=lambda+.25*pairs.reduce((s,x,i)=>s+weights[i]*dot(x,x),0);
  const momentum=(Math.sqrt(L)-Math.sqrt(lambda))/(Math.sqrt(L)+Math.sqrt(lambda));
  function step(b){
    const g=b.map((v,i)=>lambda*(v-base[i]));
    for(let i=0;i<pairs.length;i++){
      const x=pairs[i];
      const p=weights[i]/(1+Math.exp(dot(x,b)));
      for(let j=0;j<g.length;j++)g[j]-=x[j]*p;
    }
    return b.map((v,i)=>Math.max(floor[i],v-g[i]/L));
  }
  const objective=b=>pairs.reduce((s,x,i)=>s+weights[i]*Math.log1p(Math.exp(-dot(x,b))),0)+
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
