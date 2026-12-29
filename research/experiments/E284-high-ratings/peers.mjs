import assert from 'node:assert/strict';
import {fitPeers,published} from '../E282-rating-models/peers.mjs';
import {features} from '../E282-rating-models/features.mjs';
import {mean} from '../E282-rating-models/metrics.mjs';
import {contextualRating} from '../../../lib/public-scoring.js';
import '../E283-performance-review/performance.js';

export function maximum(model){
  return [2200,2500,2800,3200].map(rating=>{
    const d=contextualRating(rating,100,30,model);
    return {rating,support:d.effectiveSides,adjusted:d.adjusted,value:d.adjusted?d.rating:null};
  });
}
export function diagnostics(reference,settings,calibration){
  const current=calibration.context.sf19.model;
  const peer=fitPeers(reference),baseline=published(current),rows=[];
  function add(shared,moves,timeControl,matches){
    const game=features(moves,timeControl);
    const {rating,n,stratum,id}=shared;
    const quality=game.sf19Quality;
    const old=baseline({rating,quality}),next=peer({rating,quality,context:game.context},settings);
    const adjusted=contextualRating(rating,quality,n,current);
    assert.equal(adjusted.adjusted,old.supported);
    const view=globalThis.E283.review({mode:'context',scope:'lichess-blitz',rating,decisions:n,
      first:matches.first,equal:matches.equal,contested:Math.round(game.legacy.contestedFraction*n),
      rank:next.rank,effective:next.effective});
    assert(!('estimate' in view));
    rows.push({id,stratum,rating,old,next,view:view.reason||view.type,
      movement:adjusted.adjusted?adjusted.rating-rating:null});
  }
  function summarize(sample){
    const moved=sample.filter(r=>r.movement!==null);
    const stats=k=>({crps:mean(sample.map(r=>r[k].crps)),rank:mean(sample.map(r=>r[k].rank)),
      below10:sample.filter(r=>r[k].rank<.1).length,above90:sample.filter(r=>r[k].rank>=.9).length,
      weak:sample.filter(r=>r[k].effective<20).length});
    const views={};
    for(const r of sample)views[r.view]=(views[r.view]||0)+1;
    return {sides:sample.length,games:new Set(sample.map(r=>r.id)).size,views,shipped:stats('old'),peer:stats('next'),
      adjusted:moved.length,roundedUnchanged:moved.filter(r=>Math.round(r.movement)===0).length,
      within50:moved.filter(r=>Math.abs(r.movement)<=50).length,
      meanAbsChange:moved.length?mean(moved.map(r=>Math.abs(r.movement))):null};
  }
  return {add,finish:()=>({ordinary:summarize(rows.filter(r=>r.stratum==='ordinary')),
    high:summarize(rows.filter(r=>r.rating>=2200)),upper:summarize(rows.filter(r=>r.rating>=2200&&r.rating<2500)),
    elite:summarize(rows.filter(r=>r.rating>=2500)),
    maximum:{sf19:maximum(current),sf18:maximum(calibration.context.model)}})};
}
