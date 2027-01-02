import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,groups,each,near} from '../E386-order-scale/order.mjs';
import {band,metrics,sum} from '../E415-direction-costs/direction.mjs';

export const sets={plain:['B','H','plain'],pace:['B','H','plain','pace']};
const beginners=bands.slice(0,2);

export function agree(r,keys){
  const scores=keys.filter(k=>k!=='B').map(k=>r[k]);
  assert(scores.every(Number.isFinite));
  return scores.every(v=>v>r.B)||scores.every(v=>v<r.B)?r.H:r.B;
}

export function constraints(rows,queries,keys,grid){
  assert(keys.includes('B'));
  const D=grid?display:x=>x;
  const protectedRows=rows.filter(p=>D(p.B)<=p.y).sort((a,b)=>b.B-a.B);
  return queries.map(r=>{
    const f=keys.map(k=>r[k]);
    assert(f.every(Number.isFinite));
    const lo=D(Math.min(...f)),hi=D(Math.max(...f)),target=D(r.y),B=D(r.B);
    const floors=[];
    for(const p of protectedRows){
      const floor=D(p.B);
      if(floor<=lo)break;
      if(keys.every(k=>p[k]<=r[k]))floors.push(floor);
    }
    assert(lo<=B&&B<=hi&&(!floors.length||floors[0]<=B));
    return {lo,hi,B,y:r.y,target,floors};
  });
}

export function maximum(records,k){
  assert(Number.isInteger(k)&&k>=0);
  return sum(records,({lo,hi,B,y,target,floors})=>{
    const limit=floors[k]??lo;
    const best=Math.min(hi,Math.max(limit,target));
    const gain=Math.abs(y-B)-Math.abs(y-best);
    assert(gain>=0);
    return gain;
  })/records.length;
}

export function boundary(records,required){
  assert(records.length&&Number.isFinite(required)&&required>=0);
  const maxCount=Math.max(...records.map(r=>r.floors.length));
  const free=maximum(records,maxCount),safe=maximum(records,0);
  const sufficient=gain=>gain>0&&gain+1e-8>=required;
  let left=0,right=maxCount;
  if(!sufficient(free))return {required,safe,free,minimum:null};
  while(left<right){
    const mid=(left+right)>>>1;
    if(sufficient(maximum(records,mid)))right=mid;
    else left=mid+1;
  }
  assert(sufficient(maximum(records,left)));
  if(left)assert(!sufficient(maximum(records,left-1)));
  return {required,safe,free,minimum:left,
    prior:left?maximum(records,left-1):null,at:maximum(records,left)};
}

export function study(rows,keys,grid,prior){
  const scored=rows.map(r=>({...r,proposal:agree(r,keys)}));
  const actions=each(Object.keys(groups),g=>{
    const group=scored.filter(r=>groups[g].includes(band(r.y)));
    assert.equal(group.length,prior[g].n);
    return metrics(group,'proposal','full',grid);
  });
  const retained=beginners.every(b=>actions[b].gain>0&&actions[b].gain>=prior[b].required);
  const losses=[...bands.slice(2,5),'under2000','general'].filter(b=>actions[b].gain<0);
  const unsafe=!!(actions.general.further||actions.general.tie);
  const limits=each(beginners,b=>{
    const queries=rows.filter(r=>band(r.y)===b);
    const result=boundary(constraints(rows,queries,keys,grid),prior[b].required);
    if(keys.includes('pace'))near(result.free,prior[b].ceilings.history.gain);
    return result;
  });
  const costs=Object.values(limits).map(t=>t.minimum);
  return {limits,minimum:costs.includes(null)?null:Math.max(...costs),actions,retained,losses,unsafe};
}

export function report(rows,prior){
  const sparse=bands.filter(b=>prior.grid.groups[b].n<100);
  const scales=each(['grid','raw'],s=>each(Object.keys(sets),key=>
    study(rows,sets[key],s==='grid',prior[s].groups)));
  for(const s of Object.values(scales))for(const b of beginners){
    const a=s.plain.limits[b],c=s.pace.limits[b];
    assert(c.free+1e-8>=a.free&&c.safe+1e-8>=a.safe);
    if(a.minimum!==null)assert(c.minimum!==null&&c.minimum<=a.minimum);
  }
  const pass=Object.keys(sets).filter(k=>!sparse.length&&Object.values(scales).every(s=>
    s[k].retained&&!s[k].unsafe&&!s[k].losses.length));
  return {scales,sparse,pass};
}
