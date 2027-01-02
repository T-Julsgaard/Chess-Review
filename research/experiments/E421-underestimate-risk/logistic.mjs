import assert from 'node:assert/strict';

const vec=n=>new Float64Array(n);
function dot(a,b){
  assert.equal(a.length,b.length);
  let s=0;
  for(let i=0;i<a.length;i++)s+=a[i]*b[i];
  return s;
}
export function sigmoid(v){
  const u=Math.exp(-Math.abs(v));
  return v>=0?1/(1+u):u/(1+u);
}
function standard(x,mean,sd){
  assert.equal(x.length,mean.length);
  const a=vec(mean.length+1);
  a[0]=1;
  for(let j=0;j<x.length;j++)a[j+1]=sd[j]?(x[j]-mean[j])/sd[j]:0;
  return a;
}
export function probability({mean,sd,beta},x){
  const p=sigmoid(dot(beta,standard(x,mean,sd)));
  assert(Number.isFinite(p));
  return p;
}

export function fit(rows){
  const n=rows.length;
  assert(n&&rows.every(r=>[0,1].includes(r.t)&&r.x.every(Number.isFinite)));
  const d=rows[0].x.length+1,penalty=.05;
  const mean=Array(d-1).fill(0),sd=mean.slice();
  let events=0;
  for(const {x,t} of rows){
    events+=t;
    for(let j=0;j<mean.length;j++)mean[j]+=x[j]/n;
  }
  assert(events>0&&events<n);
  for(const {x} of rows)for(let j=0;j<mean.length;j++)sd[j]+=(x[j]-mean[j])**2/n;
  for(let j=0;j<mean.length;j++)sd[j]=sd[j]<1e-20?0:Math.sqrt(sd[j]);
  const X=rows.map(({x})=>standard(x,mean,sd));
  // Cholesky factor of a global upper bound on the logistic Hessian.
  const L=Array.from({length:d},()=>vec(d));
  for(const a of X)for(let i=0;i<d;i++){
    const row=L[i],v=.25*a[i]/n;
    for(let j=0;j<=i;j++)row[j]+=v*a[j];
  }
  for(let i=0;i<d;i++)for(let j=0;j<=i;j++){
    let v=L[i][j]+(i===j&&i>0?penalty:0);
    for(let k=0;k<j;k++)v-=L[i][k]*L[j][k];
    if(i===j)assert(v>0);
    L[i][j]=i===j?Math.sqrt(v):v/L[j][j];
  }
  const beta=vec(d),gradient=vec(d);
  beta[0]=Math.log(events/(n-events));
  for(let iter=0;iter<=1000;iter++){
    gradient.fill(0);
    for(let i=0;i<n;i++){
      const a=X[i],res=(sigmoid(dot(a,beta))-rows[i].t)/n;
      for(let j=0;j<d;j++)gradient[j]+=a[j]*res;
    }
    for(let j=1;j<d;j++)gradient[j]+=penalty*beta[j];
    const residual=Math.max(...gradient.map(Math.abs));
    if(residual<=1e-6)return {mean,sd,beta:Array.from(beta),iter,residual,n,events};
    for(let i=0;i<d;i++){
      for(let k=0;k<i;k++)gradient[i]-=L[i][k]*gradient[k];
      gradient[i]/=L[i][i];
    }
    for(let i=d-1;i>=0;i--){
      for(let k=i+1;k<d;k++)gradient[i]-=L[k][i]*gradient[k];
      gradient[i]/=L[i][i];
      beta[i]-=gradient[i];
    }
  }
  throw Error('Logistic fit did not converge');
}
