import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';

export const builds=['nodes18','nodes19'];
export const scales=['wdl','curve'];
export const methods=['matched','unmatched',...scales];
export const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const calc={wdl:engineExpectedPoints,curve:s=>expectedPoints(s,{slopePerPawn:.5})};
const eps=1e-12;

export function measure(roots,pairs) {
  assert.equal(roots.length,pairs.length);
  const x={n:roots.length,lostMate:false,severe:false};
  for(const key of scales) {
    const fn=calc[key],plies=[];
    let sum=0,legal=0,contested=0,severe=false;
    for(const [i,{ply,legal:n}] of roots.entries()) {
      assert(Number.isInteger(n)&&n>=2);
      assert(Number.isInteger(ply)&&ply>=0&&(!i||ply>roots[i-1].ply));
      const rows=pairs[i];
      assert(rows.length===1||rows.length===2);
      const a=rows[0].score,b=rows.at(-1).score;
      if(a.mate>0&&!(b.mate>0))x.lostMate=true;
      const best=fn(a),played=fn(b);
      if(best>.05&&best<.95)contested++;
      if(best<.10-eps)continue;
      const loss=Math.max(0,best-played);
      if(loss>=.30-eps)severe=true;
      sum+=loss;
      legal+=Math.log(n);
      plies.push(ply);
    }
    const o=plies.length;
    x.severe||=severe;
    x[key]={severe,plies,point:o>=10&&contested>=5?
      {o,c:contested/roots.length,l:legal/o,v:sum/o}:null};
  }
  x.veto=x.severe||x.lostMate;
  return x;
}

export const point=x=>each(scales,k=>x[k].point);
export const comparable=(a,b)=>Math.max(a.o,b.o)<=1.5*Math.min(a.o,b.o)&&
  Math.abs(a.c-b.c)<=.15+eps&&Math.abs(a.l-b.l)<=.5+eps;

export function index(rows) {
  assert(rows.length%3===0);
  return each(scales,key=>{
    const ref=[];
    for(let i=0;i<rows.length;i+=3){
      const triple=rows.slice(i,i+3).map(x=>x[key]).filter(x=>x!==null);
      for(const x of triple){
        assert(Number.isInteger(x.o)&&x.o>=10);
        assert(x.c>=0&&x.c<=1&&x.v>=0&&x.v<=1&&x.l>=Math.log(2)-eps);
      }
      if(triple.length)ref.push(triple);
    }
    return ref;
  });
}

// Restore exactly one unit per contributing account, also when only one
// game in a triple met all three conditions. Give tied losses half credit.
export function percentile(x,ref) {
  if(!x)return {accounts:0,matched:null,unmatched:null};
  let accounts=0,matched=0,unmatched=0;
  for(const games of ref) {
    let n=0,total=0,hits=0;
    for(const g of games) {
      const credit=Math.abs(g.v-x.v)<=eps?.5:Number(g.v>x.v);
      total+=credit;
      if(comparable(x,g)) {hits+=credit;n++;}
    }
    unmatched+=total/games.length;
    if(n){matched+=hits/n;accounts++;}
  }
  return {accounts,matched:accounts>=200?matched/accounts:null,
    unmatched:ref.length>=200?unmatched/ref.length:null};
}

export function flag(percentiles,veto) {
  if(percentiles.includes(null))return null;
  assert(percentiles.length>0&&percentiles.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  if(!veto&&percentiles.every(p=>p>=.90-eps))return 1;
  return percentiles.every(p=>p<=.10+eps)?-1:0;
}
export function score(x,indexed) {
  const ranks=each(scales,k=>percentile(x[k].point,indexed[k]));
  const flags=each(methods,k=>flag(scales.includes(k)?[ranks[k].matched]:
    scales.map(s=>ranks[s][k]),x.veto));
  const thin=scales.some(k=>!x[k].point);
  const vetoed=x.veto&&flag(scales.map(s=>ranks[s].matched),false)===1;
  return {ranks,flags,thin,vetoed,severe:x.severe,lostMate:x.lostMate};
}
export function evaluate(left,right,ref) {
  assert.equal(left.n,right.n);
  const overlap=each(scales,k=>{
    const a=left[k].plies,b=new Set(right[k].plies);
    const both=a.filter(j=>b.has(j)).length;
    return {both,union:a.length+b.size-both};
  });
  return {n:left.n,nodes18:score(left,ref.nodes18),nodes19:score(right,ref.nodes19),overlap};
}
