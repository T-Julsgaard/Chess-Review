import assert from 'node:assert/strict';
import {fitHuber} from '../../../tools/calibration/fit-huber.mjs';
import {predict} from '../../../tools/calibration/fit-rating.mjs';

export const movesGrid=[false,true].flatMap(clock=>[
  ...[10,100].flatMap(lambda=>[100,250].map(delta=>({kind:'huber',clock,lambda,delta}))),
  ...[2,3].flatMap(depth=>[80,160].map(rounds=>({kind:'boost',clock,depth,rounds})))
]);
export function refit(engine){
  assert(['sf18','sf19'].includes(engine));
  return {kind:'huber',legacy:true,clock:false,...(engine==='sf18'?{lambda:1,delta:100}:{lambda:10,delta:250})};
}
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const median=a=>{
  const b=a.slice().sort((x,y)=>x-y);
  return (b[Math.floor(b.length/2)]+b[Math.floor((b.length-1)/2)])/2;
};
const bounded=v=>Math.max(-250,Math.min(250,v));
function evaluate(tree,row){
  let node=tree;
  while(node.name)node=row[node.name]<=node.cut?node.left:node.right;
  return node.value;
}
// Deterministic histogram gradient boosting with a clipped Huber gradient.
// Quantile cuts and missing-clock replacements are learned in training only.
function boost(rows,names,{depth,rounds}){
  const indices=rows.map((_,i)=>i),target=rows.map(r=>r.ratingTarget);
  const initial=median(target),values=rows.map(()=>initial),trees=[];
  const bins=names.map(name=>{
    const ordered=rows.map(r=>r[name]).sort((a,b)=>a-b);
    const cuts=[...new Set(Array.from({length:31},(_,i)=>ordered[Math.floor(rows.length*(i+1)/32)]))];
    const index=rows.map(row=>{
      const i=cuts.findIndex(c=>row[name]<=c);
      return i<0?cuts.length:i;
    });
    return {name,cuts,index};
  });
  const errors=new Float64Array(rows.length);
  function split(ids,levels){
    const total=ids.reduce((sum,i)=>sum+errors[i],0);
    const leaf={value:.05*total/(ids.length+10)};
    if(!levels||ids.length<80)return leaf;
    let choice,gain=0;
    for(const {name,cuts,index} of bins){
      const counts=new Int32Array(cuts.length+1),sums=new Float64Array(cuts.length+1);
      for(const i of ids){counts[index[i]]++;sums[index[i]]+=errors[i]}
      let left=0,partial=0;
      for(let j=0;j<cuts.length;j++){
        left+=counts[j];partial+=sums[j];
        const right=ids.length-left;
        if(left<40||right<40)continue;
        const improvement=partial**2/(left+10)+(total-partial)**2/(right+10)-total**2/(ids.length+10);
        if(improvement>gain){gain=improvement;choice={name,cut:cuts[j]}}
      }
    }
    if(!choice)return leaf;
    const {name,cut}=choice,left=[],right=[];
    for(const i of ids)(rows[i][name]<=cut?left:right).push(i);
    return {name,cut,left:split(left,levels-1),right:split(right,levels-1)};
  }
  for(let t=0;t<rounds;t++){
    for(const i of indices)errors[i]=bounded(target[i]-values[i]);
    const tree=split(indices,depth);
    trees.push(tree);
    for(const i of indices)values[i]+=evaluate(tree,rows[i]);
  }
  return {initial,trees};
}
export function fitMoves(train,settings){
  assert(train.length>0&&train.every(r=>r.split==='train'&&Number.isFinite(r.ratingTarget)));
  if(settings.kind==='median')return {constant:median(train.map(r=>r.ratingTarget))};
  const source=settings.legacy?'legacy':'rich';
  const names=Object.keys(train[0][source]),impute={};
  if(settings.clock){
    for(const name of Object.keys(train[0].clock)){
      const observed=train.map(row=>row.clock[name]).filter(Number.isFinite);
      if(!observed.length)continue;
      impute[name]=mean(observed);
      names.push(name);
    }
  }
  assert(!names.some(n=>/rating|target|opponent|result|player|split|outcome/i.test(n)));
  const rows=train.map(r=>({...prepare({source,impute,names},r),split:'train',ratingTarget:r.ratingTarget}));
  const model={source,names,impute,settings};
  if(settings.kind==='boost')return {...model,...boost(rows,names,settings)};
  assert.equal(settings.kind,'huber');
  const linear=fitHuber(rows,settings.lambda,names,settings.delta);
  assert(linear.converged,'Huber failed to converge');
  return {...model,linear};
}
function prepare({source,impute,names},row){
  const values={...row[source]};
  for(const [name,mu] of Object.entries(impute))values[name]=row.clock[name]??mu;
  assert(names.every(k=>Number.isFinite(values[k])));
  return values;
}
export function estimate(model,row){
  if(Number.isFinite(model.constant))return model.constant;
  const x=prepare(model,row);
  return model.linear?predict(model.linear,x):model.trees.reduce((s,t)=>s+evaluate(t,x),model.initial);
}
