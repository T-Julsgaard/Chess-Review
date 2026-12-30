import assert from 'node:assert/strict';
import {publicGameAccuracy, publicMoveQuality, ratingGameQuality, movesOnlyRating, contextualRating} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';
import {observe,identify} from '../E302-zero-opportunity/metrics.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

export const fitted=['wdl','accuracy','ending'];
export const methods=['shipped',...fitted];
export function decisions(packed,roots,line,quality){
  const moves=observe(packed,roots,line);
  for(const [i,{ply}] of roots.entries()){
    const scores=packed[ply].map(decode);
    moves[i].quality=publicMoveQuality(scores[0].score,scores.at(-1).score,quality,{top:moves[i].top}).quality;
  }
  return moves;
}
export function measures(moves){
  const {warn,cut}=identify(moves), trim=warn&&cut>=10;
  const accuracy=publicGameAccuracy(moves);
  return {wdl:ratingGameQuality(moves),accuracy,
    ending:trim?publicGameAccuracy(moves.slice(0,cut)):accuracy,
    n:moves.length,trim,cut,warn};
}
export function fit(rows){
  assert(rows.length&&rows.every(r=>r.role==='train'));
  return Object.fromEntries(fitted.map(k=>[k,{bandwidth:200,peers:rows.map(r=>{
    const quality=r.q[k];
    assert(Number.isFinite(quality)&&quality>=0&&quality<=100&&r.rating>0);
    return {rating:r.rating,quality,weight:1};
  })}]));
}
export function evaluate(moves,rating,models,cal){
  assert(moves.length>=10);
  const q=measures(moves);
  const fixed=movesOnlyRating(moves,cal.movesOnly.sf19.model);
  const out={q,rating,account:display(rating),moves:display(fixed)};
  for(const key of methods){
    const original=key==='shipped', model=original?cal.context.sf19.model:models[key];
    const value=q[original?'wdl':key];
    const n=key==='ending'&&q.trim?q.cut:q.n;
    const c=contextualRating(rating,value,n,model);
    const raw=c?.adjusted?c.rating:fixed;
    out[key]={raw,shown:display(raw),p:c?.adjusted?c.percentile:null,
      effective:c?.effectiveSides??0,supported:!!c?.adjusted};
  }
  return out;
}
