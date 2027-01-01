import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {assign,digest,ridge,fitFold} from '../E404-pace-risk/risk.mjs';
import {paired} from '../E404-pace-risk/compare.mjs';
import {kinds} from './repeat.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const sum=(list,f)=>list.reduce((s,r)=>s+f(r),0);
const count=(list,f)=>sum(list,r=>Number(f(r)));

export function add(supported,summaries){
  assert.equal(supported.length,summaries.length);
  return supported.map((r,j)=>{
    const [i,history,a]=summaries[j];
    assert.equal(r.i,i);assert.equal(r.x.length,202);assert.equal(history.length,17);
    const exposure=k=>{
      const {normal,pressure,events,ordinary,games,expected}=a[k];
      return [normal,pressure,events,ordinary,games,expected];
    };
    const x=r.x.concat(history,kinds.flatMap(exposure),kinds.map(k=>a[k].repeated));
    assert(x.length===240&&x.every(Number.isFinite));
    return {...r,x};
  });
}
function score(rows,k,prior){
  const before=fitFold(rows,k);
  assert.deepEqual(before.proof,prior.proof[k]);
  const train=rows.filter(r=>r.fold!==k),test=rows.filter(r=>r.fold===k);
  const control=ridge(train,237),repeat=ridge(train,240);
  const predictions=test.map(({x,...r},i)=>{
    const old=before.predictions[i];
    assert.equal(r.i,old.i);
    return {...r,base:old.pace,exposure:control.predict(x),repeat:repeat.predict(x)};
  });
  return {predictions,proof:{k,n:test.length,exposure:control.proof,repeat:repeat.proof,
    digest:digest(predictions.map(r=>[r.i,r.base,r.exposure,r.repeat]))}};
}
export function reach(rows,lookup,grid){
  const project=grid?display:x=>x;
  const repeated=r=>kinds.some(k=>lookup.get(r.i)?.[k].repeated);
  const gain=(r,value)=>Math.abs(project(r.B)-r.y)-Math.abs(project(value)-r.y);
  const safe=r=>repeated(r)&&display(r.B)>display(r.y);
  const best=r=>safe(r)?Math.max(r.y,r.H):r.B;
  const n=rows.length;
  assert(n);
  for(const r of rows){
    if(safe(r))assert(project(best(r))<project(r.B));
    assert(gain(r,best(r))>=0);
  }
  const ceiling=sum(rows,r=>gain(r,best(r)))/n;
  const required=Math.max(0,sum(rows,r=>gain(r,r.H))/n/2);
  return {n,supported:count(rows,r=>lookup.has(r.i)),repeats:count(rows,repeated),admitted:count(rows,safe),
    unconditionalWorse:count(rows,r=>repeated(r)&&gain(r,r.H)<0),
    unconditionalFurther:count(rows,r=>repeated(r)&&project(r.B)<=r.y),
    ceiling,required,possible:ceiling>0&&ceiling>=required};
}
function summary(rows,lookup){
  const list=rows.filter(r=>lookup.has(r.i)).map(r=>lookup.get(r.i));
  return each(kinds,k=>{
    const totals=each(['normal','pressure','events','ordinary','games','expected','flexible','variable','repeated'],
      a=>sum(list,v=>v[k][a]));
    return {n:list.length,...totals};
  });
}
export function report(people,pace,summaries,prior){
  const {supported}=assign(people,pace);
  const rows=add(supported,summaries);
  const input=digest(rows.map(r=>[r.i,r.cell,r.fold,r.x]));
  const folds=[0,1,2,3,4].map(f=>score(rows,f,prior));
  const held=folds.flatMap(f=>f.predictions);
  assert(held.length===4207&&new Set(held.map(r=>r.i)).size===held.length);
  const compare=(a,b)=>paired(held.map(r=>({...r,control:r[a],pace:r[b]})));
  const comparisons={primary:compare('exposure','repeat'),full:compare('base','repeat'),
    control:compare('base','exposure')};
  for(const k of Object.keys(prior.comparison)){
    const a=prior.comparison[k],b=comparisons.full[k];
    assert.equal(a.n,b.n);assert.equal(a.pace,b.control);
    assert.equal(comparisons.primary[k].pace,b.pace);
    assert.equal(comparisons.primary[k].control,comparisons.control[k].pace);
  }
  const lookup=new Map(summaries.map(([i,,a])=>[i,a]));
  const groups=each([...names,'all'],k=>{
    const list=k==='all'?people:people.filter(r=>band(r.y)===k);
    const raw=reach(list,lookup,false),grid=reach(list,lookup,true);
    for(const [s,g] of Object.entries({raw,grid}))
      assert.equal(g.required,prior.actions.pace[s].groups[k].required);
    return {raw,grid,summary:summary(list,lookup)};
  });
  const sparse=kinds.filter(k=>groups.all.summary[k].variable<100);
  const positive=c=>['brier','worse'].every(k=>c[k].support&&c[k].lower>0);
  const advance=!sparse.length&&positive(comparisons.primary)&&positive(comparisons.full);
  const possible=names.slice(0,2).every(k=>groups[k].raw.possible&&groups[k].grid.possible);
  return {input,proof:folds.map(f=>f.proof),comparisons,groups,sparse,advance,possible};
}
