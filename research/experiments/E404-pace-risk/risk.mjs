import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

export const digest=v=>hash(JSON.stringify(v));
export const eligible=r=>display(r.H)<display(r.B);
const sum=(list,f)=>list.reduce((s,x)=>s+f(x),0);
export const loss=(v,y)=>Math.abs(display(v)-y);
export function observation(B,H,control,rich,values){
  const [base,inc]=control.split('+').map(Number);
  const [lo,mid,hi]=values.slice().sort((a,b)=>a-b);
  const x=[B,H,B-H,display(B),display(H),B-display(B),H-display(H),
    base,inc,hi-lo,mid,...Object.values(rich)];
  assert(x.length===190&&x.every(Number.isFinite));
  assert(!Object.keys(rich).some(k=>/rating|target|label|opponent|player|split|result|outcome|direct|clock|weight|sample|fold/i.test(k)));
  const cell=[display(B),display(H),control].join(':');
  const fold=parseInt(hash('E404:'+cell).slice(0,8),16)%5;
  return {x,cell,fold};
}
export function population(histories,rows,fit){
  const keys=Object.keys(rows[0].x.rich);
  const people=[];
  for(const [i,r] of histories.entries()){
    if(r.sample!=='general')continue;
    const B=sum(r.B,x=>x)/3,H=r.H;
    const rich=rows[i].x.rich;
    assert.deepEqual(Object.keys(rich),keys);
    const delta=loss(H,r.y)-loss(B,r.y);
    people.push({i,y:r.y,B,H,delta,...observation(B,H,fit[3*i].timeControl,rich,r.B)});
  }
  assert.equal(people.length,10000);
  assert.equal(people.filter(eligible).length,4241);
  return people;
}
const vec=d=>new Float64Array(d);
export function ridge(train,d){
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
  function predict(values){
    standard(values);
    let s=intercept;
    for(let j=0;j<d;j++)s+=x[j]*beta[j];
    assert(Number.isFinite(s));
    return Math.max(0,Math.min(1,s));
  }
  return {predict,proof:digest({intercept,mean,sd,beta})};
}

export function assign(people,pace){
  const data=new Map(pace),invalid={},supported=[];
  assert.equal(data.size,pace.length);
  assert.equal(data.size,people.filter(eligible).length);
  for(const r of people){
    if(!eligible(r))continue;
    const values=data.get(r.i);
    if(typeof values==='string'){
      assert(/^[a-zA-Z]+$/.test(values));
      invalid[values]=(invalid[values]??0)+1;
      continue;
    }
    assert(Array.isArray(values)&&values.length===12&&values.every(Number.isFinite));
    supported.push({...r,x:r.x.concat(values)});
  }
  return {supported,invalid};
}

export function fitFold(supported,k,base=190){
  const train=supported.filter(r=>r.fold!==k),test=supported.filter(r=>r.fold===k);
  const cells=new Set(train.map(r=>r.cell));
  assert(test.length&&test.every(r=>!cells.has(r.cell)));
  const control=ridge(train,base),pace=ridge(train,base+12);
  const predictions=test.map(({x,...r})=>({...r,control:control.predict(x),pace:pace.predict(x)}));
  return {predictions,proof:{k,n:train.length,test:test.length,control:control.proof,pace:pace.proof,
    digest:digest(predictions.map(r=>[r.i,r.control,r.pace]))}};
}
