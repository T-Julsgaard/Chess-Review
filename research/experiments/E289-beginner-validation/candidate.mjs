import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {book,enrich} from '../E284-high-ratings/style.mjs';

export function fit(rows){
  assert(rows.length&&rows.every(r=>r.split==='train'&&r.stratum==='ordinary'));
  // Build opening statistics in rating units before replacing the learning target.
  const index=book(rows);
  const x=rows.map(r=>({...enrich(index,r,true),ratingTarget:r.ratingTarget<1000?200:0}));
  const model=fitMoves(x,{kind:'boost',depth:3,rounds:160,clock:false});
  return {model,index};
}
export function risk({model,index},{rich,keys}){
  const v=estimate(model,enrich(index,{rich,keys}))/200;
  assert(Number.isFinite(v));
  return Math.max(0,Math.min(1,v));
}
export function adjust(plain,timed,probability){
  assert([plain,timed,probability].every(Number.isFinite));
  assert(probability>=0&&probability<=1&&Math.abs(timed-plain)<=100+1e-8);
  const deduction=300*probability*Math.min(1,Math.max(0,(1600-plain)/400));
  return {plain:Math.max(400,plain-deduction),timed:Math.max(400,timed-deduction)};
}

export function localRank(reference,rating,quality){
  assert(reference.length>=180&&[rating,quality].every(Number.isFinite));
  const distances=reference.map(r=>Math.abs(r.rating-rating)).sort((a,b)=>a-b);
  const radius=distances[179];
  let n=0,rank=0;
  for(const r of reference){
    if(Math.abs(r.rating-rating)>radius)continue;
    assert(Number.isFinite(r.quality));
    n++;
    rank+=r.quality<quality?1:r.quality===quality?.5:0;
  }
  assert(n>=180);
  return {n,radius,rank:rank/n};
}
