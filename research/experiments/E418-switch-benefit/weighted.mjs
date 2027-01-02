import assert from 'node:assert/strict';

const sum=(list,f)=>list.reduce((s,x)=>s+f(x),0);

// Weighted E413 normal equations. Use the same weights in scaling and fitting.
const vec=d=>new Float64Array(d);
export function solve(train,d){
  const n=sum(train,r=>r.weight);
  assert(Number.isFinite(n)&&train.every(r=>r.weight>0&&Number.isFinite(r.target)));
  assert(n>0&&d>0);
  const mean=vec(d),sd=vec(d),x=vec(d);
  const intercept=sum(train,r=>r.weight*r.target)/n;
  for(const r of train)for(let a=0;a<d;a++)mean[a]+=r.weight*r.x[a]/n;
  for(const r of train)for(let a=0;a<d;a++)sd[a]+=r.weight*(r.x[a]-mean[a])**2/n;
  for(let i=0;i<d;i++)sd[i]=sd[i]<1e-20?0:Math.sqrt(sd[i]);
  const standard=values=>{
    assert(values.length>=d);
    for(let i=0;i<d;i++)x[i]=sd[i]?(values[i]-mean[i])/sd[i]:0;
  };
  const G=Array.from({length:d},()=>vec(d)),b=vec(d);
  for(const r of train){
    standard(r.x);
    const diff=r.target-intercept;
    for(let j=0;j<d;j++){
      const v=r.weight*x[j]/n,row=G[j];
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
  return s;
}
