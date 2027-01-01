import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {prepare,sample} from '../E396-history-cap/cap.mjs';

export const families={responsive:[.5,1],flat:[0,1],order:[0,Infinity]};
const keys=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const scales=['raw','grid'],beginners=['below','lower'];
const bands=[...beginners,'midLow','midHigh','upper','high'];
const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
export function protection({S,y}){
  assert(Number.isFinite(S)&&Number.isInteger(y)&&y>0);
  if(S<=y)return S;
  const d=display(S);
  return d>0&&d<=display(y)?d-25:-Infinity;
}
export function reference(rows){
  return rows.map(({S,H,y},id)=>{
    assert(Number.isFinite(H));
    const F=protection({S,y});
    assert(F<=S);
    return {S,H,F,id};
  }).filter(r=>Number.isFinite(r.F));
}
// No response restrictions across two different held reference sets.
export function lower(ref,s,h,a,b,skip=-1){
  let bound=-Infinity;
  for(const r of ref){
    if(r.id===skip||r.H>h)continue;
    const value=r.S<=s?r.F+a*(s-r.S):b===1?s-(r.S-r.F):-Infinity;
    if(value>bound)bound=value;
  }
  return Math.min(s,bound);
}
// Independent sorted scan on raw S. The left prefix and right suffix
// each contribute a maximum intercept, followed by the query shift.
export function sortedCheck(ref,s,h,a,b,skip=-1){
  const sorted=ref.filter(r=>r.id!==skip&&r.H<=h).sort((x,y)=>x.S-y.S);
  let i=0,left=-Infinity,right=-Infinity;
  for(;i<sorted.length&&sorted[i].S<=s;i++)
    left=Math.max(left,sorted[i].F-a*sorted[i].S);
  if(Number.isFinite(b))for(;i<sorted.length;i++)
    right=Math.max(right,sorted[i].F-b*sorted[i].S);
  return Math.min(s,Math.max(left+a*s,Number.isFinite(b)?right+b*s:-Infinity));
}
export function base(S,H,a){
  return H>=S?S:a*S+(1-a)*H;
}
export function forecast(S,H,ref,n,family,skip=-1){
  assert(Number.isFinite(S));
  if(!Number.isFinite(H)||n-(skip>=0?1:0)<=0)return S;
  const [a,b]=families[family];
  return Math.max(base(S,H,a),lower(ref,S,H,a,b,skip));
}
export function compute(rows,extra,family){
  const ref=reference(rows),[a,b]=families[family];
  function one(r,i){
    const {S,H,y}=r;
    const held=forecast(S,H,ref,rows.length,family,i);
    assert(Number.isFinite(held)&&held<=S);
    const out={...prepare(r),cap:held,band:band(y)};
    if(i===-1)return out;
    const floor=lower(ref,S,H,a,b),prior=base(S,H,a),full=Math.max(floor,prior);
    if(i<36){
      for(const skip of [-1,i]){
        const v=lower(ref,S,H,a,b,skip),z=sortedCheck(ref,S,H,a,b,skip);
        assert(v===z||Math.abs(v-z)<1e-8);
      }
    }
    assert(floor<=S&&floor>=protection(r));
    assert(full<=S&&held<=full);
    assert(S>y||full===S);
    assert(display(S)>display(y)||display(full)===display(S));
    return {...out,prior,floor,full};
  }
  return {general:rows.map(one),supplement:extra.map(r=>one(r,-1)),references:ref.length};
}
export function optimistic(rows,field,grid){
  const project=grid?display:x=>x;
  let gain=0,movable=0;
  for(const r of rows){
    const before=project(r.S),y=r.y;
    const lo=r[field]===-Infinity?(grid?0:-Infinity):project(r[field]);
    assert(lo<=before);
    const best=Math.min(before,Math.max(lo,project(y)));
    assert(Number.isFinite(best));
    if(lo<before)movable++;
    const difference=Math.abs(y-before)-Math.abs(y-best);
    assert(difference>=0);
    gain+=difference;
  }
  return {gain:gain/rows.length,movable};
}
function group(rows,prior){
  const held=sample(rows);
  assert(held.n>0&&held.n===prior.n);
  for(const s of scales){
    const x=held[s];
    assert.deepEqual(x.S,prior[s].S);
    assert.deepEqual(x.direct,prior[s].direct);
    const limits=keys(['floor','full','prior'],k=>optimistic(rows,k,s==='grid'));
    assert(limits.full.gain<=limits.floor.gain&&limits.full.gain<=limits.prior.gain);
    x.limits=limits;
  }
  return held;
}
const meets=(value,goal)=>value>0&&value>=goal;
export function report(plain,extras,prior){
  let previous=null;
  return keys(Object.keys(families),family=>{
    const {general:all,supplement,references}=compute(plain,extras,family);
    if(previous)for(const [i,r] of all.entries()){
      for(const k of ['floor','full','prior','cap'])assert(r[k]<=previous[i][k],k);
    }
    previous=all;
    const groups={all:group(all,prior.all),under2000:group(all.filter(r=>r.y<2000),prior.under2000),
      ...keys(bands,k=>group(all.filter(r=>r.band===k),prior[k]))};
    const targeted=keys(beginners,k=>sample(supplement.filter(r=>band(r.start)===k)));
    const checks=keys(scales,s=>{
      const g=k=>groups[k][s];
      const retained=beginners.every(k=>meets(g(k).cap.gain,g(k).required));
      const losses=['midLow','midHigh','upper','under2000','all'].filter(k=>g(k).cap.gain<0);
      const unsafe=[groups.all,...Object.values(targeted)].some(t=>t[s].cap.further>0||t[s].cap.roundedTie>0);
      const ruledOut=beginners.filter(k=>!meets(g(k).limits.floor.gain,g(k).required));
      return {retained,losses,unsafe,ruledOut};
    });
    const sparse=bands.slice(0,5).filter(k=>groups[k].n<75);
    const fail=Object.values(checks).some(c=>!c.retained||c.losses.length||c.unsafe);
    return {references,groups,targeted,checks,sparse,decision:fail?'reject':sparse.length?'unresolved':'development pass'};
  });
}
