import assert from 'node:assert/strict';
import {digest,ridge} from '../E404-pace-risk/risk.mjs';
const sum=(list,f)=>list.reduce((s,x)=>s+f(x),0);

// Serialization of E404's standardized ridge. Require exact equality
// to the frozen solver, including every in-sample probability.
const vec=d=>new Float64Array(d);
function solve(train,d){
  const n=train.length;
  assert(n>0&&d>0);
  const mean=vec(d),sd=vec(d),x=vec(d);
  const intercept=sum(train,r=>Number(r.delta>0))/n;
  for(const r of train)for(let a=0;a<d;a++)mean[a]+=r.x[a]/n;
  for(const r of train)for(let a=0;a<d;a++)sd[a]+=(r.x[a]-mean[a])**2/n;
  for(let i=0;i<d;i++)sd[i]=sd[i]<1e-20?0:Math.sqrt(sd[i]);
  const standard=values=>{
    assert(values.length>=d);
    for(let i=0;i<d;i++)x[i]=sd[i]?(values[i]-mean[i])/sd[i]:0;
  };
  const G=Array.from({length:d},()=>vec(d)),b=vec(d);
  for(const r of train){
    standard(r.x);
    const diff=Number(r.delta>0)-intercept;
    for(let j=0;j<d;j++){
      const v=x[j]/n,row=G[j];
      b[j]+=v*diff;
      for(let k=0;k<=j;k++)row[k]+=v*x[k];
    }
  }
  const L=Array.from({length:d},()=>vec(d)),z=vec(d),beta=vec(d);
  for(let i=0;i<d;i++){
    G[i][i]+=.05;
    for(let j=0;j<=i;j++){
      let v=G[i][j];
      for(let k=0;k<j;k++)v-=L[i][k]*L[j][k];
      if(i===j)assert(v>0);
      L[i][j]=i===j?Math.sqrt(v):v/L[j][j];
    }
    let v=b[i];
    for(let j=0;j<i;j++)v-=L[i][j]*z[j];
    z[i]=v/L[i][i];
  }
  for(let i=d-1;i>=0;i--){
    let v=z[i];
    for(let j=i+1;j<d;j++)v-=L[j][i]*beta[j];
    beta[i]=v/L[i][i];
  }
  for(let i=0;i<d;i++){
    let residual=-b[i];
    for(let j=0;j<d;j++)residual+=G[Math.max(i,j)][Math.min(i,j)]*beta[j];
    assert(Math.abs(residual)<1e-8);
  }
  return {intercept,mean:Array.from(mean),sd:Array.from(sd),beta:Array.from(beta)};
}
export function predict(model,values){
  const {intercept,mean,sd,beta}=model;
  assert(mean.length===sd.length&&sd.length===beta.length&&values.length>=mean.length);
  let s=intercept;
  for(let i=0;i<mean.length;i++){
    const v=sd[i]?(values[i]-mean[i])/sd[i]:0;
    s+=v*beta[i];
  }
  assert(Number.isFinite(s));
  return Math.max(0,Math.min(1,s));
}
export function save(train,d){
  const model=solve(train,d),reference=ridge(train,d);
  const {intercept,mean,sd,beta}=model;
  const proof=digest({intercept,mean:Float64Array.from(mean),sd:Float64Array.from(sd),beta:Float64Array.from(beta)});
  assert.equal(reference.proof,proof);
  const readback=JSON.parse(JSON.stringify(model));
  for(const r of train)assert.equal(predict(readback,r.x),reference.predict(r.x));
  return {model,proof};
}
export function bins(rows,key){
  const edges=[0,.1,.25,.5,.75,.9];
  return edges.map((low,i)=>{
    const part=rows.filter(r=>r[key]>=low&&r[key]<(edges[i+1]??Infinity));
    const n=part.length;
    return {low,n,mean:n?sum(part,r=>r[key])/n:null,worse:sum(part,r=>Number(r.delta>0))};
  });
}
