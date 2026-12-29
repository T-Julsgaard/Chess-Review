import assert from 'node:assert/strict';
import {choice,display} from '../E285-engine-performance/performance.mjs';
import {mean,ratingStats} from '../E282-rating-models/metrics.mjs';

export const categories=['first','tie','small','uncertain','other'];
export function classify(pair,outcome){
  const x=choice(pair,outcome);
  const a=pair[0].score,b=pair.at(-1).score;
  const cpGap=Number.isFinite(a.cp)&&Number.isFinite(b.cp)?Math.abs(a.cp-b.cp):null;
  const uncertain=x.mateChange||cpGap>100;
  const group=x.first?'first':x.tied?'tie':uncertain?'uncertain':x.near?'small':'other';
  const included=['first','tie','small'].includes(group);
  assert(!included||x.near&&!uncertain);
  return {...x,group,included,cpGap};
}
export function measure(rows,pairs,outcome){
  const moves=rows.map(r=>{
    assert(r.eligible&&r.legalChoices>1);
    const x=classify(pairs[r.ply-1],outcome);
    assert.equal(x.first,r.top);assert.equal(x.wdl,r.loss);
    return {...x,ply:r.ply};
  });
  assert.equal(new Set(moves.map(m=>m.ply)).size,moves.length);
  const counts=Object.fromEntries(categories.map(k=>[k,moves.filter(x=>x.group===k).length]));
  const worst=moves.reduce((a,x)=>x.first||x.loss<=0||a&&a.loss>=x.loss?a:x,null);
  return {moves,counts,worst};
}
export function compare(a,b){
  const n=a.moves.length;
  assert(n&&n===b.moves.length);
  assert.deepEqual(a.moves.map(x=>x.ply),b.moves.map(x=>x.ply));
  const result={};
  for(const field of ['first','included']){
    let onlyA=0,onlyB=0;
    for(let i=0;i<n;i++){
      const left=a.moves[i][field],right=b.moves[i][field];
      if(left&&!right)onlyA++;
      if(right&&!left)onlyB++;
    }
    result[field]={mismatch:100*(onlyA+onlyB)/n,gap:100*Math.abs(onlyA-onlyB)/n};
  }
  return {...result,improvement:result.first.mismatch-result.included.mismatch,
    gapChange:result.included.gap-result.first.gap};
}
export function paired(rows){
  const groups=new Map();
  for(const r of rows){
    if(!groups.has(r.id))groups.set(r.id,[]);
    groups.get(r.id).push(r.improvement);
  }
  assert(groups.size&&[...groups.values()].every(g=>g.length===2));
  const values=[...groups.values()].map(mean),seed0=287,draws=new Float64Array(10000);
  let seed=seed0;
  for(let i=0;i<draws.length;i++){
    let total=0;
    for(let j=0;j<values.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      total+=values[Math.floor(values.length*seed/4294967296)];
    }
    draws[i]=total/values.length;
  }
  draws.sort();
  return {gain:mean(values),lower:draws[249],upper:draws[9750]};
}
const large=x=>x.loss>.10+1e-12;
function build(rows,engine,other){
  const counts=Object.fromEntries(categories.map(k=>[k,rows.reduce((s,r)=>s+r[engine].counts[k],0)]));
  const outside=mean(rows.map(r=>100*(r[engine].counts.other+r[engine].counts.uncertain)/r[engine].moves.length));
  let severe=0,confirmed=0,worstSevere=0,worstConfirmed=0;
  for(const r of rows){
    for(const [j,x] of r[engine].moves.entries()){
      if(!large(x))continue;
      severe++;
      const yes=large(r[other].moves[j]);
      if(yes)confirmed++;
      if(x===r[engine].worst){worstSevere++;if(yes)worstConfirmed++}
    }
  }
  const ratings=Object.fromEntries(['shipped','e284','masked'].map(k=>[k,ratingStats(rows,r=>r[engine][k])]));
  return {counts,outside,severe,confirmed,worstSevere,worstConfirmed,ratings};
}
export function summarize(rows){
  if(!rows.length)return {games:0,sides:0};
  const avg=fn=>mean(rows.map(fn)),both=rows.filter(r=>r.sf19.worst&&r.sf18.worst);
  const ratings=Object.fromEntries(['shipped','e284','masked'].map(k=>{
    const diffs=rows.map(r=>Math.abs(display(r.sf19[k])-display(r.sf18[k])));
    return [k,{meanGap:mean(diffs),same:diffs.filter(d=>!d).length,atLeast200:diffs.filter(d=>d>=200).length}];
  }));
  return {games:new Set(rows.map(r=>r.id)).size,sides:rows.length,decisions:rows.reduce((s,r)=>s+r.n,0),
    firstMismatch:avg(r=>r.first.mismatch),combinedMismatch:avg(r=>r.included.mismatch),
    firstGap:avg(r=>r.first.gap),combinedGap:avg(r=>r.included.gap),
    comparableWorst:both.length,sameWorst:both.filter(r=>r.sf19.worst.ply===r.sf18.worst.ply).length,
    ratings,sf19:build(rows,'sf19','sf18'),sf18:build(rows,'sf18','sf19')};
}
export function evaluate(rows){
  const bands={ordinary:r=>r.stratum==='ordinary',low:r=>r.rating<1000,middle:r=>r.rating>=1000&&r.rating<1800,
    strong:r=>r.rating>=1800&&r.rating<2200,upper:r=>r.rating>=2200&&r.rating<2500,
    elite:r=>r.rating>=2500,high:r=>r.rating>=2200,short:r=>r.n>=10&&r.n<=14,all:()=>true};
  const metrics={},failures=[],unresolved=[];
  for(const [name,fn] of Object.entries(bands)){
    const group=rows.filter(fn),x=metrics[name]=summarize(group);
    if(name==='ordinary'){
      assert.equal(x.games,160);assert.equal(x.sides,320);
      x.interval=paired(group);
      if(x.interval.gain<3||x.interval.lower<=0)failures.push('primary');
      if(x.sf19.outside<10||x.sf18.outside<10)failures.push('indiscriminate');
    }
    if(x.games<40){unresolved.push(name);continue}
    if(x.combinedMismatch>x.firstMismatch+2||x.combinedGap>x.firstGap+2)failures.push(name);
  }
  return {failures,unresolved,metrics};
}
