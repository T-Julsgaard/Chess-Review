import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,exchange} from '../E386-order-scale/order.mjs';
import {contrast} from '../E401-history-order/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {assess} from '../E413-rank-pace/assessment.mjs';
import {models} from './scale.mjs';

const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const sum=(list,f)=>list.reduce((s,x)=>s+f(x),0);
const lower=bands.slice(0,2),middle=bands.slice(2,4);

export function profile(values){
  const n=values.length,mean=sum(values,v=>v)/n;
  const sd=Math.sqrt(sum(values,v=>(v-mean)**2)/n);
  const a=values.slice().sort((x,y)=>x-y);
  return {mean,sd,percentiles:[.01,.1,.5,.9,.99].map(p=>a[Math.ceil(n*p)-1])};
}

export function large(rows,reps=5000){
  const n=rows.length;
  assert(n>0&&reps>=40);
  const indicators=rows.map(({y,B,pace})=>{
    const v=display(pace),b=display(B),d=Math.abs(v-y)-Math.abs(b-y);
    return [Number(d>=100),Number(d<=-100),Number(d>=100&&b<=y&&v<b)];
  });
  const a=[[],[],[]];
  let seed=414;
  for(let j=0;j<reps;j++){
    const total=[0,0,0];
    for(let i=0;i<n;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const v=indicators[Math.floor(seed/4294967296*n)];
      for(let k=0;k<3;k++)total[k]+=v[k];
    }
    for(let k=0;k<3;k++)a[k].push(total[k]/n);
  }
  const tail=Math.floor(reps*.025);
  return Object.fromEntries(['worse','better','further'].map((key,j)=>{
    a[j].sort((x,y)=>x-y);
    const count=sum(indicators,r=>r[j]);
    return [key,{count,rate:count/n,lower:a[j][tail],upper:a[j][reps-tail-1]}];
  }));
}

export function decide(raw,grid,broad){
  const sparse=bands.filter(b=>grid.groups[b].n<100);
  const transfer=grid.groups.general.pace.gain.lower>0&&[raw,grid].every(s=>
    bands.slice(0,4).every(b=>s.groups[b].pace.gain.mean>0));
  const safe=[raw,grid].every(s=>s.retained&&!s.losses.length&&!s.unsafe);
  return {transfer,broad,safe,sparse,pass:transfer&&broad&&safe&&!sparse.length};
}

export function evaluate(rows,predictions,prior=null){
  assert.equal(rows.length,predictions.length);
  const data=rows.map(({i,y,B,H,fold},j)=>{
    const p=predictions[j];
    assert.equal(p.i,i);
    return {i,y,B,H,fold,plain:p.plain.score,pace:p.pace.score};
  });
  const list=k=>data.map(r=>r[k]);
  const values=each(models,list);
  const raw=assess(data,values,false),grid=assess(data,values,true);
  const select=(key,b)=>data.filter(r=>band(r.y)===b).map(r=>({B:r[key],H:r.pace}));
  const comparisons=each(['B','plain'],key=>each(lower,a=>each(middle,b=>contrast(select(key,a),select(key,b)))));
  const broad=Object.values(comparisons).every(c=>lower.every(a=>middle.every(b=>c[a][b].lower>0)));
  const severe=each([...bands,'general'],b=>large(data.filter(r=>b==='general'||band(r.y)===b)));
  const scale=each(['B',...models],key=>profile(list(key)));
  const clamped=each(models,key=>({low:predictions.filter(r=>r[key].clipped<0).length,
    high:predictions.filter(r=>r[key].clipped>0).length}));
  let difference=null;
  if(prior){
    const original=each(models,k=>exchange(list('B'),predictions.map(p=>p[k].rank),list('fold')).O);
    assert.equal(digest(original),prior.matched);
    difference=each(models,k=>{
      const delta=values[k].map((v,i)=>Math.abs(display(v)-display(original[k][i])));
      return {meanAbsolute:sum(delta,v=>v)/delta.length,changed:delta.filter(v=>v>0).length,
        by100:delta.filter(v=>v>=100).length};
    });
  }
  return {n:data.length,raw,grid,severe,scale,clamped,difference,comparisons,
    checks:decide(raw,grid,broad),predictions:digest(predictions)};
}
