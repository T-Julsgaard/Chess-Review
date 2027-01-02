import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups,near} from '../E386-order-scale/order.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';

const scales=['grid','raw'],refs=['B','R'],caps=['50','100','full'];
const beginnings=bands.slice(0,2),middle=bands.slice(2,4);
const tests=[...bands,'under2000','general'];
const target=(s,x)=>s==='grid'?display(x):x;
const gap=(s,x,y)=>Math.abs(target(s,x)-y);
const amount=cap=>cap==='full'?Infinity:Number(cap);

export function upper({S,B,R},action,cap){
  assert(S<=R&&caps.includes(cap));
  let limit;
  if(action==='restore')limit=R;
  else if(action==='others')limit=S<R?S:Math.max(B,R);
  else if(action==='both')limit=Math.max(B,R);
  else throw Error('Unknown action');
  return Math.min(S+amount(cap),limit);
}

export function oracle(r,action,cap){
  return Math.max(r.S,Math.min(r.y,upper(r,action,cap)));
}

export function impact(r,v,s,k){
  const {S,y}=r;
  const old=gap(s,S,y),ref=gap(s,r[k],y),after=gap(s,v,y);
  const a=target(s,r[k]),b=target(s,v),hurt=old>ref+1e-8;
  return {gain:ref-after,hurt:Number(hurt),improved:Number(hurt&&after<old-1e-8),
    recovered:Number(hurt&&after<=ref+1e-8),remaining:hurt?Math.max(0,after-ref):0,
    newHarm:Number(!hurt&&after>ref+1e-8),repairs:hurt?old-after:0,elsewhere:hurt?0:old-after,
    further:Number(b<a&&a<=y),tie:Number(s==='grid'&&b<a&&a===display(y))};
}

export function minimum(gains,deficit){
  let k=0;
  if(deficit<=1e-7)return k;
  for(const g of gains.slice().sort((a,b)=>b-a)){
    k++;deficit-=g;
    if(deficit<=1e-7)return k;
  }
  return null;
}

function totals(rows,values,s,k,ideal){
  const list=rows.map((r,j)=>impact(r,values[j],s,k));
  const result=each(Object.keys(list[0]),name=>sum(list,p=>p[name]));
  const n=list.length;
  if(ideal&&k==='R')result.actions=minimum(list.map(p=>p.repairs+p.elsewhere),
    result.repairs+result.elsewhere-result.gain);
  for(const name of ['gain','repairs','elsewhere'])result[name]/=n;
  return result;
}

function summary(rows,values,ideal=false){
  return each(scales,s=>each([...beginnings,...middle,'general'],b=>{
    const ids=rows.flatMap((r,i)=>b==='general'||r.b===b?[i]:[]);
    const sub=ids.map(i=>rows[i]),pred=ids.map(i=>values[i]);
    return each(refs,k=>totals(sub,pred,s,k,ideal));
  }));
}

function state(prior){
  return each(scales,s=>each(tests,b=>{
    const {n,fromB,fromR,required}=prior[s].table[b];
    return {n,required,B:fromB.gain*n,R:fromR.gain*n,
      furtherB:fromB.further,furtherR:fromR.further,
      tieB:fromB.tie??0,tieR:fromR.tie??0};
  }));
}

function update(st,r,v){
  assert(v>=r.S);
  for(const s of scales)for(const k of refs){
    const pre=impact(r,r.S,s,k),post=impact(r,v,s,k);
    for(const b of [r.b,'general',...(r.b==='high'?[]:['under2000'])]){
      const t=st[s][b];
      t[k]+=post.gain-pre.gain;
      t['further'+k]+=post.further-pre.further;
      t['tie'+k]+=post.tie-pre.tie;
    }
  }
}

export function checks(st){
  const valid=fn=>scales.every(s=>fn(st[s]));
  const retained=valid(v=>beginnings.every(b=>v[b].B>0&&v[b].B/v[b].n+1e-8>=v[b].required));
  const averages=retained&&valid(v=>[...middle,'upper','under2000','general'].every(b=>v[b].B>=-1e-7));
  const rank=valid(v=>middle.every(b=>v[b].R>=-1e-7));
  const safe=each(refs,k=>valid(v=>!v.general['further'+k]&&!v.general['tie'+k]));
  return {retained,averages,rank,safe,feasible:averages&&rank&&safe.B&&safe.R};
}

function verify(summary,st){
  for(const s of scales)for(const [b,r] of Object.entries(summary[s]))for(const k of refs){
    const expected=st[s][b];
    near(r[k].gain,expected[k]/expected.n);
    assert.equal(r[k].further,expected['further'+k]);
    assert.equal(r[k].tie,expected['tie'+k]);
  }
}

export function bounds(rows,prior,action,cap){
  const st=state(prior);
  const values=rows.map(r=>{
    const x=oracle(r,action,cap),limit=upper(r,action,cap);
    for(const s of scales){
      assert(gap(s,x,r.y)<=gap(s,r.S,r.y)+1e-8);
      for(const k of refs){
        const ideal=impact(r,x,s,k),ceiling=impact(r,limit,s,k);
        assert.equal(ideal.further,ceiling.further);
        assert.equal(ideal.tie,ceiling.tie);
      }
    }
    update(st,r,x);
    return x;
  });
  const result=summary(rows,values,true);
  verify(result,st);
  return {checks:checks(st),result};
}

export function scan(rows,prior,risk,cap){
  const st=state(prior);
  const sorted=rows.filter(r=>r.S<r.R).sort((a,b)=>b[risk]-a[risk]);
  let prefixes=0,averages=0,rank=0,safe=0,best=null;
  function check(n){
    prefixes++;
    const c=checks(st);
    if(!c.averages)return;
    averages++;
    if(c.rank)rank++;
    if(c.feasible)safe++;
    const further=st.grid.general.furtherR;
    if(!best||further<best.further)best={n,further,checks:c,state:structuredClone(st)};
  }
  check(0);
  for(const [j,r] of sorted.entries()){
    assert(Number.isFinite(r[risk]));
    update(st,r,upper(r,'restore',cap));
    if(r[risk]!==sorted[j+1]?.[risk])check(j+1);
  }
  if(best){
    const ids=new Set(sorted.slice(0,best.n));
    const values=rows.map(r=>ids.has(r)?upper(r,'restore',cap):r.S);
    best.result=summary(rows,values);
    verify(best.result,best.state);
    delete best.state;
  }
  return {prefixes,averages,rank,safe,best};
}

export function report(held,original){
  const sparse=bands.filter(b=>held.filter(r=>band(r.y)===b).length<100);
  const results=each(['plain','pace'],key=>{
    const rows=held.map(r=>({B:r.B,R:r[key],S:policy(r,key,'protected'),y:r.y,b:band(r.y),
      control:r.risk[key].natural,full:r.risk[key].protected}));
    const prior=original.results[key].protected.scales;
    for(const b of tests)assert.equal(rows.filter(r=>groups[b].includes(r.b)).length,prior.grid.table[b].n);
    const start=summary(rows,rows.map(r=>r.S));
    verify(start,state(prior));
    const ideal=each(['restore','others','both'],action=>each(caps,cap=>bounds(rows,prior,action,cap)));
    const real=each(['control','full'],risk=>each(caps,cap=>scan(rows,prior,risk,cap)));
    return {start,ideal,real};
  });
  return {sparse,results};
}
