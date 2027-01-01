import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const keys=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const count=(rows,f)=>rows.filter(f).length;
const avg=(rows,f)=>rows.reduce((s,r)=>s+f(r),0)/rows.length;
const err=(p,y)=>Math.abs(p-y);
const eps=1e-8;

export function project({labels,B,H,S,y,start,sample},grid){
  assert.equal(labels.length,3);
  assert(labels.every(v=>Number.isInteger(v)&&v>0&&v<2500));
  assert.equal(labels[0],start);assert.equal(labels[2],y);
  assert.equal(B.length,3);assert([S,H,...B].every(Number.isFinite));
  const lo=Math.min(...labels),hi=Math.max(...labels);
  const score=grid?display:x=>x;
  return {lo,hi,labels,start,y,sample,span:hi-lo,cross:band(lo)!==band(hi),
    B:score(avg(B,x=>x)),H:score(H),S:score(S),direct:score(B[2])};
}

export function paired({B,H,lo,hi,labels,y,start}){
  const gain=t=>err(B,t)-err(H,t);
  const low=Math.min(gain(lo),gain(hi)),high=Math.max(gain(lo),gain(hi));
  assert(labels.every(t=>gain(t)>=low-eps&&gain(t)<=high+eps));
  const alwaysFurther=H<B&&B<=lo;
  if(alwaysFurther)assert(high<eps);
  return {low,high,first:gain(start),third:gain(y),alwaysFurther,
    further:H<B&&B<=y,worse:high<0};
}

function single(rows,k){
  const best=avg(rows,r=>Math.max(0,r.lo-r[k],r[k]-r.hi));
  const first=avg(rows,r=>err(r[k],r.start)),third=avg(rows,r=>err(r[k],r.y));
  const over300=count(rows,r=>r[k]-r.y>=300);
  const persistent=count(rows,r=>r[k]-r.hi>=300);
  assert(best<=Math.min(first,third)+eps&&persistent<=over300);
  return {first,third,best,bias:avg(rows,r=>r[k]-r.y),over300,persistent,
    halfRemovable:third>0&&2*best<=third};
}

export function summary(rows){
  const n=rows.length;
  if(!n)return {n};
  const spans=rows.map(r=>r.span).sort((a,b)=>a-b);
  const rank=p=>spans[Math.ceil(n*p)-1];
  const pairs=rows.map(paired);
  const levels=keys(['B','H','S','direct'],k=>single(rows,k));
  const gain=keys(['first','third','low','high'],k=>avg(pairs,p=>p[k]));
  for(const k of ['first','third'])assert(Math.abs(gain[k]-(levels.B[k]-levels.H[k]))<eps);
  const harm=keys(['alwaysFurther','further','worse'],k=>count(pairs,p=>p[k]));
  assert(harm.alwaysFurther<=harm.further);
  return {n,median:rank(.5),p90:rank(.9),cross:count(rows,r=>r.cross),
    ...levels,gain,harm};
}
function group(rows){
  return {all:summary(rows),stable:summary(rows.filter(r=>r.span<=25))};
}
export function report(data){
  return keys(['raw','grid'],scale=>{
    const rows=data.map(r=>project(r,scale==='grid'));
    const general=rows.filter(r=>r.sample==='general');
    const by=key=>keys(names,k=>group(general.filter(r=>band(r[key])===k)));
    const third=by('y'),first=by('start');
    for(const groups of [third,first])
      assert.equal(Object.values(groups).reduce((s,g)=>s+g.all.n,0),general.length);
    return {third,first,total:group(general),targeted:keys(names.slice(0,2),
      k=>group(rows.filter(r=>r.sample===k)))};
  });
}
