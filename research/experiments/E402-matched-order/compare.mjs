import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {collect,rules,runFold,eligible} from './fit.mjs';

const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const sum=(a,f)=>a.reduce((s,r)=>s+f(r),0);
const names=['below','lower','midLow','midHigh','upper','high'];
const beginners=names.slice(0,2);
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const credit=(a,b)=>a<b?1:a===b?0.5:0;

export function matched(rows,group,reps=2000){
  const strata=[],pairs=[],left=new Set(),right=new Set();
  for(let f=0;f<5;f++){
    const ids=k=>rows.flatMap((r,i)=>r.fold===f&&band(r.y)===k?[i]:[]);
    const a=ids(group),b=ids('midLow');
    strata.push(a,b);
    for(const i of a)for(const j of b){
      if(display(rows[i].B)!==display(rows[j].B))continue;
      pairs.push([i,j,...rules.map(k=>credit(rows[i][k],rows[j][k]))]);
      left.add(i);right.add(j);
    }
  }
  assert(pairs.length&&reps>=40);
  const w=new Uint32Array(rows.length).fill(1);
  function estimate(){
    let n=0;
    const scores=[0,0,0,0];
    for(const p of pairs){
      const weight=w[p[0]]*w[p[1]];
      n+=weight;
      for(let j=0;j<4;j++)scores[j]+=p[j+2]*weight;
    }
    assert(n>0);
    return Object.fromEntries(rules.map((k,i)=>[k,scores[i]/n]));
  }
  const scores=estimate(),controls=rules.slice(0,3);
  const draws=each(controls,()=>new Float64Array(reps));
  let seed=402;
  for(let t=0;t<reps;t++){
    w.fill(0);
    for(const g of strata)for(let i=0;i<g.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      w[g[Math.floor(g.length*seed/4294967296)]]++;
    }
    const a=estimate();
    for(const k of controls)draws[k][t]=a.rich-a[k];
  }
  const tail=Math.floor(.025*reps);
  const change=each(controls,k=>{
    const sorted=draws[k].sort();
    return {gain:scores.rich-scores[k],low:sorted[tail],high:sorted[reps-tail-1]};
  });
  return {n:pairs.length,left:left.size,right:right.size,scores,change,
    positive:change.H.low>0&&change.both.low>0};
}

export function profile(rows,grid){
  const project=grid?display:x=>x;
  const n=rows.length;
  if(!n)return {n};
  const err=(v,r)=>Math.abs(project(v)-r.y);
  const baseline=sum(rows,r=>err(r.B,r))/n;
  const history=sum(rows,r=>err(r.H,r))/n;
  const results=each(rules,k=>{
    const value=r=>r.actions[k],cut=r=>project(value(r))<project(r.B);
    const mae=sum(rows,r=>err(value(r),r))/n;
    return {mae,gain:baseline-mae,cuts:sum(rows,r=>+cut(r)),
      further:sum(rows,r=>Number(cut(r)&&project(r.B)<=r.y)),
      tie:grid?sum(rows,r=>Number(cut(r)&&display(r.B)===display(r.y))):null,
      worse:sum(rows,r=>Number(err(value(r),r)>err(r.B,r)))};
  });
  return {n,baseline,history,required:Math.max(0,baseline-history)/2,
    eligible:sum(rows,r=>+eligible(r)),results};
}
function assess(rows,prior,grid){
  const general=rows.filter(r=>r.sample==='general');
  const groups={...each(names,k=>profile(general.filter(r=>band(r.y)===k),grid)),
    all:profile(general,grid),under2000:profile(general.filter(r=>r.y<2000),grid)};
  const targeted=each(beginners,k=>profile(rows.filter(r=>r.sample===k),grid));
  for(const k of names){
    const old=prior.third[k].all,g=groups[k];
    assert.equal(g.n,old.n);
    assert(Math.abs(g.baseline-old.B.third)<1e-8&&Math.abs(g.history-old.H.third)<1e-8);
  }
  const checks=each(rules,k=>{
    const gain=g=>groups[g].results[k].gain;
    const retained=beginners.every(g=>gain(g)>0&&gain(g)>=groups[g].required);
    const losses=['midLow','midHigh','upper','all','under2000'].filter(g=>gain(g)<0);
    const unsafe=[groups.all,...Object.values(targeted)].some(g=>g.results[k].further||g.results[k].tie);
    return {retained,losses,unsafe,pass:retained&&!losses.length&&!unsafe};
  });
  return {groups,targeted,checks};
}
export function report(data,features,prior){
  const {rows,features:input}=collect(data,features);
  const folds=[0,1,2,3,4].map(k=>runFold(rows,k));
  const held=folds.flatMap(f=>f.results).sort((a,b)=>a.i-b.i);
  assert(held.length===10445&&held.every((r,i)=>r.i===i));
  const general=held.filter(r=>r.sample==='general');
  assert.equal(general.length,10000);
  const pairs=each(beginners,k=>matched(general,k));
  const scales=each(['grid','raw'],k=>assess(held,prior[k],k==='grid'));
  const sparse=names.slice(0,5).filter(k=>scales.grid.groups[k].n<75);
  const status=each(rules,k=>Object.values(scales).some(s=>!s.checks[k].pass)?
    'reject':sparse.length?'unresolved':'development pass');
  return {input,proof:folds.map(f=>f.proof),pairs,scales,sparse,status};
}
