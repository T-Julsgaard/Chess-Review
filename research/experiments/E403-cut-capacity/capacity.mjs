import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {collect,eligible,protectedRow,runFold} from '../E402-matched-order/fit.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const each=(items,f)=>Object.fromEntries(items.map(k=>[k,f(k)]));
const sum=(list,f)=>list.reduce((s,v)=>s+f(v),0);
const count=(list,f)=>sum(list,r=>Number(f(r)));
const error=(v,y)=>Math.abs(v-y);
const selected=r=>r.actions.rich<r.B;
const small=r=>selected(r)?Math.max(r.H,r.B-50):r.B;
const gap=r=>display(r.B)-display(r.H);

export function safePrefixes(general){
  const blocks=new Map(),safe=new Set();
  for(const r of general){
    assert.equal(r.sample,'general');
    if(!eligible(r))continue;
    const k=r.fold+':'+display(r.B);
    if(!blocks.has(k))blocks.set(k,[]);
    blocks.get(k).push(r);
  }
  for(const rows of blocks.values()){
    const sorted=rows.slice().sort((a,b)=>a.rich-b.rich);
    const stop=sorted.find(protectedRow)?.rich??Infinity;
    for(const r of sorted)if(r.rich<stop)safe.add(r.i);
    const protectedRows=rows.filter(protectedRow);
    for(const r of rows)
      assert.equal(safe.has(r.i),!protectedRows.some(q=>q.rich<=r.rich));
  }
  return safe;
}
export function benefit(r,grid){
  if(!eligible(r))return 0;
  const project=grid?display:x=>x;
  const old=project(r.B),floor=project(r.H);
  const best=Math.min(old,Math.max(floor,project(r.y)));
  const value=error(old,r.y)-error(best,r.y);
  assert(value>=0&&value<=old-floor+1e-8);
  return value;
}
export function capacity(rows,safe,required,grid){
  const chosen=rows.filter(selected);
  assert(chosen.every(eligible));
  const values=rows.map(r=>benefit(r,grid)).filter(x=>x>0).sort((a,b)=>b-a);
  let total=0,i=0;
  while(i<values.length&&total<required*rows.length)total+=values[i++];
  const minimum=total>=required*rows.length?i:null;
  const best=list=>sum(list,r=>benefit(r,grid))/rows.length;
  const sameCount=sum(values.slice(0,chosen.length),x=>x)/rows.length;
  const samePeople=best(chosen),prefix=rows.filter(r=>safe.has(r.i));
  assert(sameCount+1e-8>=samePeople);
  return {required,selected:chosen.length,samePeople,sameCount,minimum,
    eligible:count(rows,eligible),possible:best(rows),prefixCount:prefix.length,prefix:best(prefix)};
}

export function measure(rows,grid,take){
  if(!rows.length)return {n:0};
  const project=grid?display:x=>x;
  const old=r=>project(r.B),next=r=>project(take(r));
  const change=r=>error(next(r),r.y)-error(old(r),r.y);
  const cut=r=>next(r)<old(r);
  for(const r of rows){
    assert(next(r)<=old(r));
    if(selected(r)){
      assert(eligible(r)&&r.actions.rich===r.H);
      assert(take(r)>=r.H&&take(r)<r.B);
    }else assert.equal(take(r),r.B);
    if(grid&&take===small)assert(old(r)-next(r)<=50);
  }
  return {n:rows.length,cuts:count(rows,cut),gain:-sum(rows,change)/rows.length,
    worse:count(rows,r=>change(r)>0),large:count(rows,r=>change(r)>=100),
    further:count(rows,r=>cut(r)&&old(r)<=r.y),
    tie:grid?count(rows,r=>cut(r)&&old(r)===display(r.y)):null};
}
export function group(rows,grid){
  const compare=list=>({original:measure(list,grid,r=>r.actions.rich),step:measure(list,grid,small)});
  const actions=rows.filter(selected);
  return {...compare(rows),close:compare(actions.filter(r=>gap(r)<=100)),
    far:compare(actions.filter(r=>gap(r)>100))};
}
function scale(general,extras,safe,prior,grid){
  const by=k=>general.filter(r=>band(r.y)===k);
  const groups={all:group(general,grid),under2000:group(general.filter(r=>r.y<2000),grid),
    ...each(names,k=>group(by(k),grid))};
  const targeted=each(names.slice(0,2),k=>group(extras.filter(r=>r.sample===k),grid));
  for(const [source,base] of [[groups,prior.groups],[targeted,prior.targeted]])
    for(const [key,g] of Object.entries(source)){
    const ref=base[key].results.rich;
    for(const k of ['cuts','further','worse','tie'])assert.equal(g.original[k],ref[k]);
    assert(Math.abs(g.original.gain-ref.gain)<1e-8);
  }
  const limits=each(names.slice(0,2),k=>capacity(by(k),safe,prior.groups[k].required,grid));
  const retained=Object.entries(limits).every(([k,l])=>groups[k].step.gain>0&&groups[k].step.gain>=l.required);
  const losses=['midLow','midHigh','upper','under2000','all'].filter(k=>groups[k].step.gain<0);
  const unsafe=[groups.all,...Object.values(targeted)].some(g=>g.step.further||g.step.tie);
  return {groups,targeted,limits,retained,losses,unsafe};
}

export function report(data,features,prior){
  const {rows,features:input}=collect(data,features);
  assert.equal(input,prior.input);
  const folds=[0,1,2,3,4].map(k=>runFold(rows,k));
  assert.deepEqual(folds.map(f=>f.proof),prior.proof);
  const held=folds.flatMap(f=>f.results).sort((a,b)=>a.i-b.i);
  assert(held.length===10445&&held.every((r,i)=>r.i===i));
  const general=held.filter(r=>r.sample==='general'),extras=held.filter(r=>r.sample!=='general');
  assert.equal(general.length,10000);
  const safe=safePrefixes(general);
  const scales=each(['grid','raw'],k=>scale(general,extras,safe,prior.scales[k],k==='grid'));
  const failed=Object.values(scales).some(s=>s.unsafe||!s.retained||s.losses.length);
  return {scales,decision:failed?'reject':'diagnostic only'};
}
