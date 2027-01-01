import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {prepare,foldFit,projection} from '../E410-pace-ranges/ranges.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const sum=(list,f)=>list.reduce((s,r)=>s+f(r),0);
const sorted=v=>v.sort((a,b)=>a-b);
const needed=n=>Math.ceil(n*85/100);

export function capacity({P,L,U,y}){
  assert([P,L,U].every(v=>display(v)===v));
  assert(L<=P&&P<=U&&U-L<=800&&Number.isInteger(y)&&y>=0&&y<=5000);
  const a=50*Math.floor(y/50),b=50*Math.ceil(y/50);
  const high=y>U,low=y<L;
  const fixed=high?Infinity:U-Math.min(L,a);
  const flexible=Math.max(P,b)-Math.min(P,a)<=800;
  const shift=low&&flexible?Math.max(0,U-a-800):null;
  if(shift!==null)assert(U-shift>=P);
  if(fixed<=800)assert(flexible);
  return {low,high,covered:!low&&!high,fixed,flexible,shift};
}

export function boundary(rows){
  const n=rows.length,target=needed(n);
  assert(n);
  const data=rows.map(capacity),count=f=>sum(data,r=>Number(f(r)));
  const covered=count(r=>r.covered),high=count(r=>r.high),low=count(r=>r.low);
  const widen=count(r=>r.shift===0),fixed=covered+widen;
  const positive=sorted(data.filter(r=>r.shift>0).map(r=>r.shift));
  const impossible=count(r=>r.low&&!r.flexible);
  const maximum=count(r=>r.flexible);
  const required=sorted(data.map(r=>r.fixed))[target-1];
  const cap=Number.isFinite(required)?Math.max(800,required):null;
  const k=Math.max(0,target-fixed),enough=positive.length>=k;
  assert.equal(low,widen+positive.length+impossible);
  assert.equal(covered+low+high,n);
  assert.equal(count(r=>r.fixed<=800),fixed);
  assert.equal(cap===800,fixed>=target);
  return {n,target,covered,low,high,widen,shiftable:positive.length,impossible,fixed,cap,maximum,
    highRecoverable:maximum-fixed-positive.length,
    moves:enough?k:null,points:enough?sum(positive.slice(0,k),v=>v):null};
}

export function costs(rows,step){
  assert(step>=0&&step<=800&&step%50===0);
  let count=0,width=0,total=0,newPossible=0,possible=0;
  for(const {L,U,y} of rows){
    const l=Math.max(0,U-800,L-step);
    assert(l<=L&&U-l<=800);
    count+=Number(l<=y&&y<=U);
    width+=U-l;
    total+=U-l+20*Math.max(0,l-y,y-U);
    newPossible+=Number(l<1000&&L>=1000);
    possible+=Number(l<1000);
  }
  return {count,width:width/rows.length,score:total/rows.length,newPossible,possible};
}

export function menu(groups){
  const bands=Object.keys(groups);
  const limits=each(bands,b=>boundary(groups[b]));
  const control=each(bands,b=>costs(groups[b].map(r=>({...r,L:r.left,U:r.right})),0));
  const all=Array.from({length:17},(_,j)=>{
    const step=j*50;
    const table=each(bands,b=>costs(groups[b],step));
    const middle=['midLow','midHigh'];
    const safe=middle.every(b=>table[b].score<=control[b].score);
    const protectedMiddle=safe&&middle.every(b=>table[b].count>=control[b].count&&
      table[b].possible<=control[b].possible);
    let fraction=1,covered=true;
    for(const b of ['below','lower']){
      const l=limits[b];
      if(l.target>l.covered)fraction=Math.min(fraction,(table[b].count-l.covered)/(l.target-l.covered));
      if(table[b].count<l.target)covered=false;
    }
    return {step,table,safe,protectedMiddle,fraction,covered};
  });
  const count=f=>sum(all,a=>Number(f(a)));
  const joint=all.filter(a=>a.safe);
  for(const b of bands){
    assert.equal(all[0].table[b].count,limits[b].covered);
    assert.equal(all.at(-1).table[b].count,limits[b].fixed);
    for(let i=1;i<all.length;i++)assert(all[i].table[b].count>=all[i-1].table[b].count);
  }
  return {limits,control,all,beginner:count(a=>a.covered),middle:joint.length,
    both:count(a=>a.covered&&a.safe),strict:count(a=>a.protectedMiddle&&a.covered),
    best:joint.length?Math.max(...joint.map(a=>a.fraction)):null};
}

export function report(people,cache,prior){
  const {rows}=prepare(people,cache);
  assert.equal(digest(rows),prior.input);
  const folds=[0,1,2,3,4].map(f=>foldFit(rows,f));
  assert.deepEqual(folds.map(f=>f.proof),prior.proof);
  const held=folds.flatMap(f=>f.held).map(({B,y,candidate,control})=>{
    const [L,U]=projection(B,candidate),[left,right]=projection(B,control);
    return {P:display(B),L,U,y,left,right};
  });
  const result=menu({...each(names,b=>held.filter(r=>band(r.y)===b)),
    under2000:held.filter(r=>r.y<2000),all:held});
  for(const [b,r] of Object.entries(prior.groups)){
    assert.equal(r.n,result.limits[b].n);
    for(const [k,v] of [['control',result.control[b]],['candidate',result.all[0].table[b]]]){
      assert.equal(v.score,r[k].score);assert.equal(v.width,r[k].width);
      assert.equal(v.count/r.n,r[k].cover);assert.equal(v.possible/r.n,r[k].possible);
    }
  }
  return {input:prior.input,proof:prior.proof,display:digest(held),...result};
}
