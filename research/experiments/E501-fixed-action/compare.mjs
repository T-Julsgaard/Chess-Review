import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,each} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,change,sum} from '../E415-direction-costs/direction.mjs';
import {solve,predict} from '../E418-switch-benefit/weighted.mjs';
import {extract} from '../E493-step-benefit/steps.mjs';
import {options} from '../E499-band-cost/cost.mjs';

const keys=['plain','pace'],sides=['down','up'],folds=[0,1,2,3,4];
const sets=key=>key==='pace'?['summary','moves','clock','full']:['summary','moves'];
const count=(rows,f)=>sum(rows,t=>Number(f(t)));
const delta=(r,s)=>display(s)-display(r.R);

export function validate(data,archive){
  assert.equal(archive.held.length,data.length);
  assert.equal(archive.clock.length,data.length);
  const seen=new Set();
  data.forEach(({i,x,timing},j)=>{
    assert(Number.isInteger(i)&&i>=0&&i<10445&&!seen.has(i));
    seen.add(i);
    const {B,H,fold}=archive.held[j];
    assert(folds.includes(fold));
    assert(Array.isArray(x)&&x.length===190&&x.every(Number.isFinite));
    assert.deepEqual(x.slice(0,7),[B,H,B-H,display(B),display(H),B-display(B),H-display(H)]);
    assert(timing===null||Array.isArray(timing)&&timing.length===12&&timing.every(Number.isFinite));
    assert.equal(archive.clock[j],timing!==null);
  });
}

export function first(t,side){
  assert(sides.includes(side));
  const ok=side==='down'?t.n>0:delta(t,t.B)>0;
  if(!ok)return null;
  const {value}=options(t,side)[0];
  assert.equal(delta(t,value),side==='down'?-50:50);
  return value;
}

export function columns({x,timing},{R,B,H,fraction},set){
  assert(sets('pace').includes(set));
  const a=[...x.slice(0,11),R,display(R),R-B,R-H,Number(fraction!==null),fraction??0];
  if(set==='moves'||set==='full')a.push(...x.slice(11));
  if(set==='clock'||set==='full')a.push(...timing);
  assert(a.every(Number.isFinite));
  return a;
}

export const gain=(t,v,grid)=>change({B:t.R,y:t.y},v,grid);
export function label(t,v){
  const y=gain(t,v,true).gain/50;
  assert(y>=-1&&y<=1);
  return y;
}

function fit(data,pool,key){
  const fits=each(sets(key),set=>{
    const examples=pool.map(({t,v})=>({weight:1,target:label(t,v),x:columns(data[t.i],t,set)}));
    return solve(examples,examples[0].x.length);
  });
  return {fits,proof:{n:pool.length,inputs:digest(pool),models:digest(fits)}};
}

export function score(data,t,fits,key){
  const use=t.clock?key:'plain';
  return each(sets(key),set=>{
    const s=use==='plain'?({clock:'summary',full:'moves'}[set]??set):set;
    const value=predict(fits[use][s],columns(data[t.i],t,s));
    assert(Number.isFinite(value));
    return Math.max(-1,Math.min(1,value));
  });
}

export function forecasts(data,archive,prior,side){
  validate(data,archive);
  const proof=[],out=each(keys,()=>[]);
  for(const k of folds){
    const inputs=each(keys,key=>data.map((_,i)=>{
      const t=extract(archive,i,key,k);
      return {t,v:first(t,side)};
    }).filter(r=>r.v!==null));
    const trained=each(keys,key=>fit(data,inputs[key].filter(({t})=>t.fold!==k&&t.clock),key));
    const fits=each(keys,key=>trained[key].fits),copy=JSON.parse(JSON.stringify(fits));
    proof.push({k,...each(keys,key=>trained[key].proof)});
    for(const key of keys){
      const held=inputs[key].filter(({t})=>t.fold===k);
      for(const [j,{t,v}] of held.entries()){
        const base=prior[key][t.i];
        for(const z of Object.keys(t))assert.equal(t[z],base[z]);
        const pred=score(data,t,fits,key);
        assert.deepEqual(pred,score(data,{...t,y:held[held.length-1-j].t.y},copy,key));
        const cost=delta(t,base.values.cost)*(side==='down'?-1:1)>0;
        out[key].push({...t,v,pred,cost});
      }
    }
  }
  for(const rows of Object.values(out))rows.sort((a,b)=>a.i-b.i);
  const missing=rows=>rows.filter(r=>!r.clock).map(({pred,...r})=>({...r,summary:pred.summary,moves:pred.moves}));
  assert.deepEqual(missing(out.plain),missing(out.pace));
  return {proof,out};
}

export function allocate(rows,names){
  const chosen=new Map(rows.map(t=>[t.i,{cost:t.cost}]));
  assert.equal(chosen.size,rows.length);
  const counts=[];
  for(const fold of folds)for(const clock of [true,false]){
    const cell=rows.filter(t=>t.clock===clock&&t.fold===fold),n=count(cell,t=>t.cost);
    for(const name of names){
      cell.sort((a,b)=>b.pred[name]-a.pred[name]||a.i-b.i);
      cell.forEach((t,j)=>{chosen.get(t.i)[name]=j<n;});
    }
    counts.push({fold,clock,eligible:cell.length,n});
  }
  return {counts,chosen};
}

// Conditional on trained scores and frozen selections, preserving rating-band counts.
export function interval(rows,fn,reps=5000){
  if(!rows.length)return null;
  const values=rows.map(fn);
  assert(values.every(Number.isFinite));
  const mean=values.reduce((a,b)=>a+b)/rows.length;
  if(rows.length<100)return {mean};
  const cells=bands.map(b=>rows.filter(t=>band(t.y)===b).map(fn));
  let seed=501;
  const samples=Array.from({length:reps},()=>{
    let v=0;
    for(const x of cells)for(let i=0;i<x.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      v+=x[Math.floor(x.length*seed/4294967296)];
    }
    return v/values.length;
  }).sort((a,b)=>a-b);
  return {mean,lo:samples[Math.floor(.025*reps)],hi:samples[Math.ceil(.975*reps)-1]};
}

const saved=(t,name,scale)=>t.use[name]?t[scale].gain:0;
function outcomes(rows,name,scale){
  const selected=rows.filter(t=>t.use[name]);
  return {n:selected.length,gain:sum(selected,t=>t[scale].gain)/rows.length,
    better:count(selected,t=>t[scale].gain>0),worse:count(selected,t=>t[scale].gain<0),
    further:count(selected,t=>t[scale].further),tie:count(selected,t=>t[scale].tie)};
}
function table(rows,names){
  if(!rows.length)return {n:0};
  const best=names.at(-1),all=['cost',...names];
  const loss=(t,s)=>(t.pred[s]-t.target)**2;
  const models=each(all,name=>({
    mse:name==='cost'?null:sum(rows,t=>loss(t,name))/rows.length,
    raw:outcomes(rows,name,'raw'),grid:outcomes(rows,name,'grid')
  }));
  const contrasts=each(all.slice(0,-1),name=>({
    mse:name==='cost'?null:interval(rows,t=>loss(t,name)-loss(t,best)),
    raw:interval(rows,t=>saved(t,best,'raw')-saved(t,name,'raw')),
    grid:interval(rows,t=>saved(t,best,'grid')-saved(t,name,'grid')),
    added:count(rows,t=>t.use[best]&&!t.use[name]),
    removed:count(rows,t=>!t.use[best]&&t.use[name])
  }));
  return {n:rows.length,models,contrasts};
}

export function analyze(data,archive,prior,ref){
  return each(sides,side=>{
    const {proof,out}=forecasts(data,archive,prior,side);
    const analysis=each(keys,key=>{
      const names=sets(key),{chosen,counts}=allocate(out[key],names);
      const rows=out[key].map(t=>({...t,target:label(t,t.v),raw:gain(t,t.v,false),
        grid:gain(t,t.v,true),use:chosen.get(t.i)}));
      const groups=each(['general',...bands],b=>{
        const set=b==='general'?rows:rows.filter(t=>band(t.y)===b);
        const m=ref.analysis[key].variants.cost.grid.table[b].fromR;
        assert.equal(count(set,t=>t.cost),side==='down'?m.cuts:m.changed-m.cuts);
        return table(set,names);
      });
      const n=groups.general.models.cost.grid.n;
      for(const name of names)assert.equal(groups.general.models[name].grid.n,n);
      return {counts,groups};
    });
    return {proof,predictions:digest(out),analysis};
  });
}
