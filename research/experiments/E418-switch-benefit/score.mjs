import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups,near,paired} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,metrics,sum} from '../E415-direction-costs/direction.mjs';
import {qualify} from '../E417-beginner-routing/route.mjs';
import {objectives,opportunity} from './switch.mjs';

export function policy(r,key,objective){
  const v=r.decision[key][objective];
  assert.equal(opportunity(r,r[key]),v!==null);
  if(v!==null)assert(Number.isFinite(v));
  return v!==null&&v>0?r.H:r[key];
}

export function additional(rows,key,reps=5000){
  const atRisk=rows.filter(r=>display(r[key])<=r.y);
  const losses=atRisk.map(r=>Math.abs(display(r.value)-r.y)-Math.abs(display(r[key])-r.y));
  const n=losses.length;
  assert(losses.every(v=>v>=0));
  if(!n)return {n,cut:0,rate:null,harm:null};
  const cut=losses.filter(x=>x>0).length;
  let seed=418;
  const rate=[],harm=[];
  for(let i=0;i<reps;i++){
    let count=0,total=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const x=losses[Math.floor(seed/4294967296*n)];
      count+=Number(x>0);total+=x;
    }
    rate.push(count/n);harm.push(total/n);
  }
  const t=Math.floor(reps*.025);
  const ci=(values,mean)=>{
    values.sort((a,b)=>a-b);
    return {mean,lower:values[t],upper:values[reps-t-1]};
  };
  return {n,cut,rate:ci(rate,cut/n),harm:ci(harm,sum(losses,v=>v)/n)};
}

export function evaluate(rows,key,grid,prior){
  const D=grid?display:x=>x;
  const fromB=metrics(rows,'value','full',grid);
  const fromR=metrics(rows.map(r=>({...r,B:r[key]})),'value','full',grid);
  near(fromB.gain-prior.changes[key].full.gain,fromR.gain);
  const switched=rows.filter(r=>r.value!==r[key]);
  assert.equal(switched.length,fromR.cuts);
  const outside=switched.filter(r=>!qualify(r,key));
  const contribution=part=>sum(part,r=>Math.abs(D(r[key])-r.y)-Math.abs(D(r.value)-r.y))/rows.length;
  near(contribution(switched),fromR.gain);
  return {n:rows.length,required:prior.required,fromB,fromR,
    opportunities:rows.filter(r=>opportunity(r,r[key])).length,
    outside:outside.length,outsideGain:contribution(outside)};
}

export function checks(items){
  const by=b=>items[b].fromB,all=items.general;
  const retained=bands.slice(0,2).every(b=>by(b).gain>0&&by(b).gain>=items[b].required);
  const losses=['midLow','midHigh','upper','general','under2000'].filter(b=>by(b).gain<0);
  const worseThanRank=['midLow','midHigh'].filter(b=>items[b].fromR.gain<0);
  const unsafe=['fromB','fromR'].filter(k=>all[k].further||all[k].tie);
  return {retained,losses,worseThanRank,unsafe,averages:retained&&!losses.length};
}

function comparison(data,key,objective,prior){
  const rows=data.map(r=>({...r,value:policy(r,key,objective)}));
  const sets=each(Object.keys(groups),g=>rows.filter(r=>groups[g].includes(band(r.y))));
  const scales=each(['grid','raw'],s=>{
    const table=each(Object.keys(sets),g=>evaluate(sets[g],key,s==='grid',prior[s].groups[g]));
    return {table,checks:checks(table)};
  });
  const result={scales};
  if(objective==='protected'){
    result.limits=each(['B',key],k=>{
      const C=rows.map(r=>display(r[k])),R=rows.map(r=>display(r.value));
      const v=paired({C,R,O:R,S:C},rows.map(r=>r.y));
      return each(Object.keys(sets),g=>{
        near(v[g].total.mean,scales.grid.table[g][k==='B'?'fromB':'fromR'].gain);
        return v[g].total;
      });
    });
    result.risk=each(bands,b=>{
      const r=additional(sets[b],key);
      assert.equal(r.cut,scales.grid.table[b].fromR.further);
      return r;
    });
  }
  return result;
}

export function report(data,prior,proof){
  const input=digest(data);
  const results=each(models,key=>each(objectives,o=>comparison(data,key,o,prior)));
  const sparse=bands.filter(b=>prior.grid.groups[b].n<100);
  const passed=each(models,k=>objectives.filter(o=>!sparse.length&&
    Object.values(results[k][o].scales).every(v=>v.checks.averages&&!v.checks.unsafe.length)));
  return {input,proof,results,sparse,passed};
}
