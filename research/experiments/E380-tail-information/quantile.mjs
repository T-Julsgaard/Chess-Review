import assert from 'node:assert/strict';

export const scale=200,lambda=.0001,s=1/scale;
export const taus=[.05,.95];
const finite=x=>assert(Number.isFinite(x));
const dot=(a,b)=>{
  let v=0;
  for(let i=0;i<a.length;i++)v+=a[i]*b[i];
  return v;
};

export function pinball(u,tau){
  finite(u);assert(taus.includes(tau));
  return u>=0?tau*u:(tau-1)*u;
}

export function columns(x,augmented){
  const {B,H}=x;
  const hinges=(v,cuts)=>cuts.map(c=>Math.max(0,v-c)/scale);
  const a=[B/scale,H/scale,...hinges(B,[1000,1400,1800]),
    ...hinges(H,[1000,1400,1800]),...hinges(H-B,[-200,0,200])];
  if(augmented)a.push(x.spread,x.weakest,x.share);
  assert(a.every(Number.isFinite));
  return a;
}

export function basis(rows,augmented){
  assert(rows.length>0&&typeof augmented==='boolean');
  const raw=rows.map(r=>columns(r,augmented));
  const means=raw[0].map((_,j)=>raw.reduce((n,r)=>n+r[j],0)/raw.length);
  const scales=means.map((v,j)=>Math.max(.05,
    Math.sqrt(raw.reduce((n,r)=>n+(r[j]-v)**2,0)/raw.length)));
  return {augmented,means,scales};
}

const design=(row,{augmented,means,scales})=>{
  const x=columns(row,augmented);
  assert(x.length===means.length&&x.length===scales.length);
  return [1,...x.map((v,j)=>(v-means[j])/scales[j])];
};

// Evaluate a mean loss. Stable forms avoid overflow and the loss of
// small positive curvature when the logistic probability rounds to one.
export function objective(X,z,b,tau,derivatives=true){
  const d=b.length,n=X.length;
  assert(n===z.length&&n&&taus.includes(tau));
  const gradient=derivatives?new Float64Array(d):null;
  const hessian=derivatives?Array.from({length:d},()=>new Float64Array(d)):null;
  let loss=0,exact=0;
  for(let i=0;i<n;i++){
    const row=X[i],delta=dot(row,b)-z[i];
    const raw=(delta>0?1-tau:-tau)*delta;
    const tail=Math.exp(-Math.abs(delta)/s);
    exact+=raw;
    loss+=raw+s*Math.log1p(tail);
    if(!derivatives)continue;
    const den=1+tail;
    const g=(delta>=0?1/den:tail/den)-tau;
    const h=tail/(den*den*s);
    for(let j=0;j<d;j++){
      const v=row[j];
      gradient[j]+=v*g;
      const weight=v*h,block=hessian[j];
      if(weight!==0)for(let k=0;k<=j;k++)block[k]+=weight*row[k];
    }
  }
  if(derivatives)for(let j=0;j<d;j++){
    gradient[j]=gradient[j]/n+lambda*b[j];
    for(let k=0;k<=j;k++)hessian[k][j]=hessian[j][k]=hessian[j][k]/n+(j===k?lambda:0);
  }
  const value=loss/n+lambda*dot(b,b)/2;
  finite(value);
  return {value,exact:exact/n,smoothed:loss/n,gradient,hessian};
}

// Lower Cholesky factor in place. Solve H v = g before taking b − step v.
function solve(h,g){
  const n=g.length,v=new Float64Array(n);
  for(let i=0;i<n;i++){
    for(let j=0;j<=i;j++){
      let t=h[i][j];
      for(let k=0;k<j;k++)t-=h[i][k]*h[j][k];
      if(i===j)assert(t>0&&Number.isFinite(t));
      h[i][j]=i===j?Math.sqrt(t):t/h[j][j];
    }
    let y=g[i];
    for(let j=0;j<i;j++)y-=h[i][j]*v[j];
    v[i]=y/h[i][i];
  }
  for(let i=n-1;i>=0;i--){
    let y=v[i];
    for(let j=i+1;j<n;j++)y-=h[j][i]*v[j];
    v[i]=y/h[i][i];
  }
  assert(v.every(Number.isFinite));
  return v;
}

const norm=g=>Math.max(...g.map(Math.abs));
export function fit(X,z,tau,maxSteps=80){
  assert(X.length&&X.length===z.length&&z.every(Number.isFinite));
  assert(X.every(x=>x[0]===1&&x.length===X[0].length&&x.every(Number.isFinite)));
  assert(Number.isInteger(maxSteps)&&maxSteps>=0&&maxSteps<=80&&taus.includes(tau));
  let b=Array(X[0].length).fill(0),halvings=0;
  b[0]=z.slice().sort((x,y)=>x-y)[Math.ceil(z.length*tau)-1];
  for(let iteration=0;iteration<=maxSteps;iteration++){
    const a=objective(X,z,b,tau);
    if(norm(a.gradient)<=1e-8){
      const check=objective(X,z,b,tau);
      const gradient=norm(check.gradient);
      assert(gradient<=1e-8&&check.value===a.value);
      assert(check.smoothed>=check.exact-1e-12&&check.smoothed-check.exact<=s*Math.log(2)+1e-12);
      return {tau,coefficients:b,iterations:iteration,halvings,gradient,
        objective:check.value,trainPinball:scale*check.exact,trainSmooth:scale*check.smoothed};
    }
    assert(iteration<maxSteps,'Nonconverged quantile fit');
    const v=solve(a.hessian,a.gradient),descent=dot(v,a.gradient);
    assert(Number.isFinite(descent)&&descent>0);
    let next;
    for(let k=0;k<=40;k++){
      const step=2**(-k),candidate=b.map((value,i)=>value-step*v[i]);
      if(objective(X,z,candidate,tau,false).value<=a.value-.0001*step*descent){
        next=candidate;halvings+=k;break;
      }
    }
    assert(next,'Line search failed');
    b=next;
  }
  assert.fail('Nonconverged quantile fit');
}

export function train(rows,augmented){
  const input=basis(rows,augmented),X=rows.map(r=>design(r,input));
  const z=rows.map(r=>(r.y-r.B)/scale);
  const fits=taus.map(t=>fit(X,z,t));
  return {input,fits};
}

export function forecast(row,model){
  const x=design(row,model.input);
  assert.equal(model.fits.length,2);
  return model.fits.map(({tau,coefficients},i)=>{
    assert(tau===taus[i]&&coefficients.length===x.length);
    const v=scale*dot(x,coefficients);finite(v);
    return v;
  });
}
