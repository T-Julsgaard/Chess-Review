import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {assign,digest,eligible,fitFold} from './risk.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const sum=(list,f)=>list.reduce((s,x)=>s+f(x),0);
const count=(list,f)=>sum(list,r=>Number(f(r)));
const credit=(a,b)=>a>b?1:a===b?.5:0;
const tests=['brier','worse','protected','close'];

export function cellStats(rows){
  const fold=rows[0].fold;
  assert(rows.every(r=>r.cell===rows[0].cell&&r.fold===fold));
  const held=rows.filter(r=>r.delta>0),better=rows.filter(r=>r.delta<0);
  const low=held.filter(r=>display(r.B)<=r.y);
  const square=k=>sum(rows,r=>(r[k]-Number(r.delta>0))**2);
  function pairs(list,close){
    let n=0,c=0,p=0;
    for(const a of list)for(const b of better){
      if(close&&(Math.abs(a.B-b.B)>10||Math.abs(a.H-b.H)>10))continue;
      n++;c+=credit(a.control,b.control);p+=credit(a.pace,b.pace);
    }
    return [n,c,p,close?0:Math.min(list.length,better.length)];
  }
  return {fold,brier:[rows.length,square('control'),square('pace'),0],
    worse:pairs(held,false),protected:pairs(low,false),close:pairs(held,true)};
}

export function paired(predictions,reps=5000){
  const cells=new Map();
  for(const r of predictions){
    if(!cells.has(r.cell))cells.set(r.cell,[]);
    cells.get(r.cell).push(r);
  }
  const stats=Array.from(cells.values(),cellStats);
  const folds=[0,1,2,3,4].map(f=>stats.filter(g=>g.fold===f));
  const draws=each(tests,()=>[]);
  let seed=404;
  for(let i=0;i<reps;i++){
    const totals=each(tests,()=>[0,0]);
    for(const list of folds)for(let j=0;j<list.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const chosen=list[Math.floor(seed/4294967296*list.length)];
      for(const k of tests){
        const [n,a,b]=chosen[k];
        totals[k][0]+=n;totals[k][1]+=k==='brier'?a-b:b-a;
      }
    }
    for(const k of tests){
      const [n,d]=totals[k];
      if(n)draws[k].push(d/n);
    }
  }
  return each(tests,k=>{
    const col=j=>sum(stats,g=>g[k][j]);
    const n=col(0),informative=count(stats,g=>g[k][0]>0),disjoint=col(3);
    const control=n?col(1)/n:null,pace=n?col(2)/n:null;
    const gain=n?(k==='brier'?control-pace:pace-control):null;
    const usable=draws[k].length===reps;
    const v=draws[k].sort((a,b)=>a-b),t=Math.floor(reps*.025);
    return {n,informative,disjoint:['worse','protected'].includes(k)?disjoint:null,
      control,pace,gain,lower:usable?v[t]:null,upper:usable?v[reps-t-1]:null,
      support:usable&&(k==='brier'||k==='close'||(disjoint>=100&&informative>=30))};
  });
}
export function changes(group,risk,k,grid){
  const project=grid?display:x=>x;
  const before=r=>project(r.B);
  const after=r=>eligible(r)&&risk.has(r.i)&&risk.get(r.i)[k]<=.05?project(r.H):before(r);
  const cut=r=>after(r)<before(r);
  const gain=(r,v)=>Math.abs(before(r)-r.y)-Math.abs(v-r.y);
  const n=group.length;
  assert(n);
  return {n,eligible:count(group,eligible),supported:count(group,r=>risk.has(r.i)),cuts:count(group,cut),
    gain:sum(group,r=>gain(r,after(r)))/n,
    required:Math.max(0,sum(group,r=>gain(r,project(r.H)))/n/2),
    worse:count(group,r=>gain(r,after(r))<0),
    further:count(group,r=>cut(r)&&before(r)<=r.y),
    tie:grid?count(group,r=>cut(r)&&before(r)===display(r.y)):null};
}
function action(people,risk,k,grid,prior){
  const report=rows=>changes(rows,risk,k,grid);
  const groups={all:report(people),under2000:report(people.filter(r=>r.y<2000)),
    ...each(names,b=>report(people.filter(r=>band(r.y)===b)))};
  for(const b of names){
    const ref=prior.third[b].all;
    assert.equal(groups[b].n,ref.n);
    assert(Math.abs(groups[b].required-Math.max(0,ref.gain.third/2))<1e-8);
  }
  const retained=names.slice(0,2).every(b=>groups[b].gain>0&&groups[b].gain>=groups[b].required);
  const losses=['midLow','midHigh','upper','under2000','all'].filter(b=>groups[b].gain<0);
  const unsafe=!!(groups.all.further||groups.all.tie);
  const sparse=names.slice(0,5).filter(b=>groups[b].n<75);
  return {groups,retained,losses,unsafe,sparse,pass:retained&&!losses.length&&!unsafe&&!sparse.length};
}

export function report(people,pace,prior){
  const {supported,invalid}=assign(people,pace);
  const input=digest(supported.map(r=>[r.i,r.cell,r.fold,r.x]));
  const folds=[0,1,2,3,4].map(k=>fitFold(supported,k));
  const predictions=folds.flatMap(f=>f.predictions);
  const risk=new Map(predictions.map(r=>[r.i,r]));
  assert.equal(risk.size,supported.length);
  const comparison=paired(predictions);
  const pursue=['brier','worse'].every(k=>comparison[k].support&&comparison[k].lower>0);
  const actions=each(['control','pace'],key=>each(['grid','raw'],s=>action(people,risk,key,s==='grid',prior[s])));
  return {input,proof:folds.map(f=>f.proof),invalid,n:risk.size,
    harm:count(predictions,r=>r.delta>0),equal:count(predictions,r=>r.delta===0),
    comparison,pursue,actions};
}
