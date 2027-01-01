import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

export const fold=i=>parseInt(hash('E402:'+i).slice(0,8),16)%5;
export const digest=v=>hash(JSON.stringify(v));
export function split(rows,k){
  assert(Number.isInteger(k)&&k>=0&&k<5);
  const c=(k+1)%5;
  return {held:rows.filter(r=>r.fold===k),cal:rows.filter(r=>r.fold===c),
    train:rows.filter(r=>r.fold!==k&&r.fold!==c)};
}
export function collect(data,features){
  assert.equal(features.length,data.length);
  const keys=Object.keys(features[0]);
  assert.equal(keys.length,179);
  assert(!keys.some(k=>/rating|target|label|opponent|player|split|result|outcome|direct|clock|weight|sample|fold/i.test(k)));
  const rows=data.map(({B:values,H,y,start,sample},i)=>{
    const rich=features[i];
    assert.deepEqual(Object.keys(rich),keys);
    const B=values.reduce((s,v)=>s+v,0)/3;
    const [lo,mid,hi]=values.slice().sort((a,b)=>a-b);
    const x=[B,H,hi-lo,mid,...Object.values(rich)];
    assert(x.every(Number.isFinite));
    return {i,fold:fold(i),B,H,y,start,sample,x};
  });
  return {rows,features:digest([keys,rows.map(r=>r.x)])};
}

const vector=d=>new Float64Array(d);
const matrix=d=>Array.from({length:d},()=>vector(d));
const mean=(rows,d)=>{
  const v=vector(d);
  for(const {x} of rows)for(let i=0;i<d;i++)v[i]+=x[i];
  return v.map(t=>t/rows.length);
};
export function moments(rows,d){
  const cells=new Map();
  for(const r of rows){
    if(r.y>=1400)continue;
    const k=display(r.B);
    if(!cells.has(k))cells.set(k,[[],[]]);
    cells.get(k)[Number(r.y>=1000)].push(r);
  }
  const scatter=matrix(d),rhs=vector(d),people=[];
  let pairs=0,strata=0;
  const outer=(v,n)=>{
    for(let i=0;i<d;i++)
      for(let j=0;j<=i;j++)scatter[i][j]+=n*v[i]*v[j];
  };
  for(const [a,b] of cells.values()){
    const n=a.length*b.length;
    if(!n)continue;
    strata++;pairs+=n;people.push(...a,...b);
    const ma=mean(a,d),mb=mean(b,d),delta=mb.map((v,i)=>v-ma[i]);
    outer(delta,n);
    for(let i=0;i<d;i++)rhs[i]+=n*delta[i];
    for(const [list,m,w] of [[a,ma,b.length],[b,mb,a.length]]){
      for(const {x} of list)outer(m.map((v,i)=>x[i]-v),w);
    }
  }
  assert(pairs>0);
  // A column with no within-cell variation or difference can still
  // vary across cells. Drop it exactly, even if centering left roundoff.
  const active=Array.from({length:d},(_,j)=>{
    for(const [a,b] of cells.values())if(a.length&&b.length){
      const v=a[0].x[j];
      if(a.some(r=>r.x[j]!==v)||b.some(r=>r.x[j]!==v))return true;
    }
    return false;
  });
  const scale=active.map((on,i)=>on?Math.sqrt(scatter[i][i]/pairs):0);
  assert(scale.every((v,i)=>Number.isFinite(v)&&(!active[i]||v>0)));
  return {pairs,strata,people:people.length,scatter,rhs,scale,center:Array.from(mean(people,d))};
}

export function fit(rows,d){
  const {pairs,strata,people,scatter,rhs,scale,center}=moments(rows,d);
  const A=(i,j)=>(scale[i]&&scale[j]?
    scatter[Math.max(i,j)][Math.min(i,j)]/pairs/scale[i]/scale[j]:0)+(i===j?.25:0);
  const c=i=>scale[i]?rhs[i]/pairs/scale[i]:0;
  const L=matrix(d),z=vector(d),beta=Array(d);
  for(let i=0;i<d;i++){
    for(let j=0;j<=i;j++){
      let v=A(i,j);
      for(let k=0;k<j;k++)v-=L[i][k]*L[j][k];
      if(i===j)assert(v>0);
      L[i][j]=i===j?Math.sqrt(v):v/L[j][j];
    }
    let v=c(i);
    for(let j=0;j<i;j++)v-=L[i][j]*z[j];
    z[i]=v/L[i][i];
  }
  for(let i=d-1;i>=0;i--){
    let v=z[i];
    for(let j=i+1;j<d;j++)v-=L[j][i]*beta[j];
    beta[i]=v/L[i][i];
  }
  for(let i=0;i<d;i++){
    let residual=-c(i);
    for(let j=0;j<d;j++)residual+=A(i,j)*beta[j];
    assert(Math.abs(residual)<1e-8);
  }
  const metadata={pairs,strata,people,d,used:scale.filter(Boolean).length,
    hash:digest({scale,center,beta})};
  function score(x){
    assert(x.length>=d);
    let v=0;
    for(let i=0;i<d;i++)if(scale[i])v+=beta[i]*((x[i]-center[i])/scale[i]);
    assert(Number.isFinite(v));
    return v;
  }
  return {metadata,score};
}

export const rules=['B','H','both','rich'];
export const eligible=r=>display(r.H)<display(r.B);
export const protectedRow=r=>r.B<=r.y||display(r.B)<=display(r.y);
export function guard(cal,key){
  const groups=new Map();
  for(const r of cal){
    if(!eligible(r))continue;
    const k=display(r.B);
    if(!groups.has(k))groups.set(k,{n:0,limit:Infinity});
    const g=groups.get(k);
    g.n++;
    if(protectedRow(r))g.limit=Math.min(g.limit,r[key]);
  }
  return r=>{
    if(!eligible(r))return false;
    const g=groups.get(display(r.B));
    return Boolean(g&&g.n>=20&&Number.isFinite(g.limit)&&r[key]<g.limit);
  };
}
export function runFold(rows,k){
  const {train,cal,held}=split(rows,k);
  const both=fit(train,2),rich=fit(train,rows[0].x.length);
  const score=({x,...r})=>({...r,both:both.score(x),rich:rich.score(x)});
  const reference=cal.map(score);
  const guards=rules.map(key=>guard(reference,key));
  const results=held.map(score).map(r=>({...r,actions:Object.fromEntries(
    rules.map((key,i)=>[key,guards[i](r)?r.H:r.B]))}));
  const proof={k,train:train.length,cal:cal.length,held:held.length,
    both:both.metadata,rich:rich.metadata,calibration:digest(reference),predictions:digest(results)};
  return {proof,results};
}
