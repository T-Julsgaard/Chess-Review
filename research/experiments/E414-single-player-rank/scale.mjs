import assert from 'node:assert/strict';
import {digest} from '../E404-pace-risk/risk.mjs';
import {prepare} from '../E410-pace-ranges/ranges.mjs';
import {fit,ranks} from '../E413-rank-pace/assessment.mjs';
import {solve,predict} from '../E413-rank-pace/ridge.mjs';

export const models=['plain','pace'];
const sorted=a=>a.slice().sort((x,y)=>x-y);

export function knots(scores,values){
  assert(scores.length&&scores.length===values.length);
  assert(scores.every(Number.isFinite)&&values.every(Number.isFinite));
  const order=sorted(scores),B=sorted(values);
  const x=[],y=[];
  for(let i=0;i<order.length;){
    let j=i,sum=0;
    while(j<order.length&&order[j]===order[i])sum+=B[j++];
    x.push(order[i]);y.push(sum/(j-i));i=j;
  }
  return {x,y};
}

export function interpolate({x,y},q){
  assert(Number.isFinite(q));
  if(q<=x[0])return y[0];
  if(q>=x.at(-1))return y.at(-1);
  let i=0,j=x.length-1;
  while(j>i+1){
    const k=(i+j)>>>1;
    if(x[k]<=q)i=k;else j=k;
  }
  return y[i]+(y[j]-y[i])*((q-x[i])/(x[j]-x[i]));
}

export function inputs(people,cache){
  const {rows,invalid}=prepare(people,cache);
  return {data:people.map((r,j)=>({...r,timing:rows[j].extra?.slice(-12)??null})),invalid,input:digest(rows)};
}

export function train(data,d=190){
  const rows=data.filter(r=>r.timing);
  const folds=[...new Set(data.map(r=>r.fold))].sort();
  const inner=folds.map(k=>fit(data,k,d));
  const seen=new Map(inner.flatMap(f=>f.predictions.map(r=>[r.i,r])));
  assert.equal(seen.size,data.length);
  const targets=ranks(rows.map(r=>r.y));
  const entries=rows.map(({x,timing},j)=>({x:x.concat(timing),target:targets[j]}));
  const B=rows.map(r=>r.B);
  const bundle={};
  for(const key of models){
    const ridge=solve(entries,key==='plain'?d:d+12);
    const table=knots(rows.map(r=>seen.get(r.i)[key]),B);
    bundle[key]={ridge,table};
  }
  return {bundle,proof:{n:data.length,supported:rows.length,inner:inner.map(f=>f.proof),hash:digest(bundle)}};
}

export function single(bundle,{x,timing}){
  assert(x.length===bundle.plain.ridge.beta.length&&x.every(Number.isFinite));
  if(timing!==null)assert(timing.length===12&&timing.every(Number.isFinite));
  const output={};
  for(const key of models){
    const timed=key==='pace'&&timing!==null;
    const {ridge,table}=bundle[timed?'pace':'plain'];
    const rank=predict(ridge,timed?x.concat(timing):x);
    const score=interpolate(table,rank);
    const clipped=rank<table.x[0]?-1:rank>table.x.at(-1)?1:0;
    output[key]={rank,score,clipped};
  }
  return output;
}

export function apply(bundle,held){
  const isolated=held.map(({x,timing,i})=>({i,...single(bundle,{x,timing})}));
  const readback=JSON.parse(JSON.stringify(bundle));
  const reverse=held.slice().reverse().map(r=>({i:r.i,...single(readback,r)})).reverse();
  assert.deepEqual(isolated,reverse);
  return isolated;
}

export function crossfit(rows,prior){
  const forecasts=new Map(),proof=[];
  for(let k=0;k<5;k++){
    const training=rows.filter(r=>r.fold!==k),test=rows.filter(r=>r.fold===k);
    const cells=new Set(training.map(r=>r.cell));
    assert(test.every(r=>!cells.has(r.cell)));
    const fit=train(training);
    for(const key of models)assert.equal(digest(fit.bundle[key].ridge),prior.proof[k][key]);
    const v=apply(fit.bundle,test);
    const original=v.map(r=>({i:r.i,plain:r.plain.rank,pace:r.pace.rank}));
    assert.equal(digest(original),prior.proof[k].forecasts);
    for(const r of v)forecasts.set(r.i,r);
    proof.push({k,...fit.proof,held:digest(v)});
  }
  assert.equal(forecasts.size,rows.length);
  const all=train(rows);
  assert.deepEqual(all.proof.inner,prior.proof);
  return {proof,all,predictions:rows.map(r=>forecasts.get(r.i))};
}
