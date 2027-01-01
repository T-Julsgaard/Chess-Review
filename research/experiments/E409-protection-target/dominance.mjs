import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {protect,each,count,band,fitted,diagnostics,action} from './target.mjs';

const strata={common:()=>0,fold:r=>r.fold,display:r=>r.fold+':'+display(r.B)};
const coordinates={direct:['direct'],dual:['direct','full'],all:['direct','full','plain']};
const scales=['grid','raw'];

export function blockers(rows,keys,stratum=strata.common){
  const groups=new Map();
  for(const r of rows){
    assert(keys.every(k=>Number.isFinite(r[k])));
    const k=stratum(r);
    if(!groups.has(k))groups.set(k,[]);
    if(protect(r))groups.get(k).push(r);
  }
  return rows.map(r=>{
    const blocked=count(groups.get(stratum(r)),p=>keys.every(k=>p[k]<=r[k]));
    assert(!protect(r)||blocked>0);
    return {...r,blocked};
  });
}

export function maximum(rows,grid,{n,required}){
  assert(n>=rows.length&&n>0&&required>=0);
  const project=grid?display:x=>x;
  const gains=new Map([[0,0]]);
  for(const r of rows){
    if(protect(r))continue;
    const ideal=Math.max(r.H,r.y);
    assert(ideal<r.B&&display(ideal)<display(r.B));
    const gain=Math.abs(project(r.B)-r.y)-Math.abs(project(ideal)-r.y);
    assert(gain>=0);
    gains.set(r.blocked,(gains.get(r.blocked)??0)+gain);
  }
  let total=0,minimum=null;
  for(const k of [...gains.keys()].sort((a,b)=>a-b)){
    total+=gains.get(k);
    if(total>0&&total>=required*n){minimum=k;break;}
  }
  return {n,required,safe:gains.get(0)/n,minimum};
}

export function bounds(held,actions){
  let previousLevel;
  return each(Object.keys(strata),level=>{
    let previous;
    const current={};
    const out=each(Object.keys(coordinates),family=>{
      const rows=blockers(held,coordinates[family],strata[level]);
      const burdens=rows.map(r=>r.blocked);
      if(previous)assert(burdens.every((x,i)=>x<=previous[i]));
      if(previousLevel)assert(burdens.every((x,i)=>x<=previousLevel[family][i]));
      current[family]=previous=burdens;
      const costs=[];
      const groups=each(scales,s=>each(['below','lower'],b=>{
        const m=maximum(rows.filter(r=>band(r.y)===b),s==='grid',actions[s].groups[b]);
        costs.push(m.minimum);
        return m;
      }));
      return {safe:count(rows,r=>!r.blocked),minimum:costs.includes(null)?null:Math.max(...costs),groups};
    });
    previousLevel=current;
    return out;
  });
}

export function report(people,supported,prior){
  const folds=[0,1,2,3,4].map(k=>fitted(supported,k,prior.proof[k]));
  const held=folds.flatMap(f=>f.predictions);
  assert.equal(held.length,4207);
  assert.equal(new Set(held.map(r=>r.i)).size,held.length);
  const actions=each(scales,s=>action(people,held,s==='grid'));
  for(const s of scales)for(const [b,r] of Object.entries(actions[s].groups)){
    const ref=prior.actions.pace[s].groups[b];
    assert.equal(r.n,ref.n);
    assert.equal(r.required,ref.required);
  }
  return {input:prior.input,proof:folds.map(f=>f.proof),diagnostics:diagnostics(held),
    actions,limits:bounds(held,actions)};
}
