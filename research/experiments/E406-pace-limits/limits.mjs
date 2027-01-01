import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {fitFold,eligible} from '../E404-pace-risk/risk.mjs';
const sum=(list,f)=>list.reduce((s,r)=>s+f(r),0);
const objectives=['below','lower','joint'];
const include=(r,k)=>k==='joint'?r.y<1000:k==='below'?r.y<800:r.y>=800&&r.y<1000;
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const error=(v,r)=>Math.abs(v-r.y);
const protectedDisplay=r=>display(r.B)<=r.y;
export function savings(r){
  assert(eligible(r));
  const old=display(r.B),floor=display(r.H);
  const best=Math.min(old-50,Math.max(floor,display(r.y)));
  const gain=error(old,r)-error(best,r);
  if(protectedDisplay(r))assert.equal(gain,-50);
  return gain;
}
const partitions={
  common:()=>0,
  fold:r=>r.fold,
  display:r=>r.fold+':'+display(r.B),
  cell:r=>r.cell
};
export function prefixes(list,score){
  const rows=list.slice().sort((a,b)=>a[score]-b[score]);
  const options=[];
  let cost=0,below=0,lower=0;
  const save=()=>options.push({cost,below,lower,joint:below+lower});
  save();
  for(let i=0;i<rows.length;i++){
    const r=rows[i];
    assert(Number.isFinite(r[score])&&eligible(r));
    if(protectedDisplay(r))cost++;
    if(r.y<800)below+=savings(r);
    else if(r.y<1000)lower+=savings(r);
    if(i===rows.length-1||r[score]!==rows[i+1][score])save();
  }
  for(const k of objectives){
    const limit=rows.find(protectedDisplay)?.[score]??Infinity;
    const free=rows.filter(r=>r[score]<limit&&include(r,k));
    // D(B)>y does not guarantee a one-step change helps, e.g.
    // 1199 against an initial display of 1200. Permit stopping early.
    let best=0;
    for(const v of new Set(free.map(r=>r[score]))){
      best=Math.max(best,sum(free,r=>r[score]<=v?savings(r):0));
    }
    assert.equal(best,Math.max(...options.filter(r=>!r.cost).map(r=>r[k])));
  }
  return options;
}
export function combine(lists,k){
  let totals=[0];
  for(const options of lists){
    const best=new Map();
    for(const r of options)best.set(r.cost,Math.max(r[k],best.get(r.cost)??-Infinity));
    const updated=Array(totals.length+options.at(-1).cost).fill(-Infinity);
    for(const [cost,v] of best)for(let i=0;i<totals.length;i++){
      if(totals[i]+v>updated[i+cost])updated[i+cost]=totals[i]+v;
    }
    totals=updated;
  }
  return totals;
}
export function analyze(held,score,required){
  let previous=null;
  return each(Object.keys(partitions),name=>{
    const groups=new Map();
    for(const r of held){
      const k=partitions[name](r);
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k).push(r);
    }
    const lists=Array.from(groups.values(),rows=>prefixes(rows,score));
    const limits=each(objectives,k=>{
      const totals=combine(lists,k);
      const i=totals.findIndex(v=>v>=required[k]);
      const minimum=i<0?null:i;
      return {safe:totals[0],maximum:Math.max(...totals),minimum};
    });
    if(previous)for(const k of objectives){
      assert(previous[k].safe<=limits[k].safe&&previous[k].maximum<=limits[k].maximum);
      assert((previous[k].minimum??Infinity)>=(limits[k].minimum??Infinity));
    }
    previous=limits;
    const bound=objectives.some(k=>limits[k].minimum===null)?null:
      Math.max(...objectives.map(k=>limits[k].minimum));
    const outcome={strata:groups.size,limits,bound};
    if(name==='common'){
      const joint=lists[0].find(r=>r.below>=required.below&&r.lower>=required.lower);
      outcome.exact=joint?.cost??null;
      assert(!joint||(bound!==null&&bound<=joint.cost));
    }
    return outcome;
  });
}
export function report(people,supported,prior){
  const folds=[0,1,2,3,4].map(f=>fitFold(supported,f));
  assert.deepEqual(folds.map(f=>f.proof),prior.proof);
  const held=folds.flatMap(f=>f.predictions);
  assert(held.length===4207&&new Set(held.map(r=>r.i)).size===4207);
  const n=each(objectives,k=>people.filter(r=>include(r,k)).length);
  const required=each(objectives.slice(0,2),k=>{
    const gain=sum(people.filter(r=>include(r,k)),
      r=>error(display(r.B),r)-error(display(r.H),r));
    assert(gain>0);
    assert.equal(gain/n[k]/2,prior.actions.pace.grid.groups[k].required);
    return gain/2;
  });
  required.joint=required.below+required.lower;
  return {n,required,control:analyze(held,'control',required),pace:analyze(held,'pace',required)};
}
