// Optional post-hoc check through the maintained evidence and scoring functions.
// Real pinned engine observations. Synthetic version markers and no fitted data.
import assert from 'node:assert/strict';
import {Chess} from '../../lib/chess.js';
import {analyseCalibratedPosition} from '../../lib/calibrated-search.js';
import {calibratedReview,scoringEvidenceComplete} from '../../lib/calibrated-review.js';

const calibration={
  version:'synthetic-defense',movesOnly:{sf19:{candidateVersion:'unit'}},
  // A well-formed artificial accuracy curve is needed for the unrelated
  // accuracy calculation. That result is neither tested nor reported.
  quality:{outcome:{slopePerPawn:1},choice:{temperature:1}},
};
const settings={engineDepth:16};
function shadow(fen,root,played) {
  function exact(move,observation) {
    const b=new Chess(fen);
    b.move(move);
    return b.isInsufficientMaterial()?{wdl:[0,1000,0]}:observation;
  }
  const ev=root.ratingEvidence;
  return {...root,ratingEvidence:{...ev,best:exact(ev.bestmove,ev.best),played:exact(played,ev.played)}};
}
function evidence(fen,played,root) {
  const move=new Chess(fen).move(played);
  const review=calibratedReview([{fen},{fen:move.after,color:move.color,from:move.from,to:move.to}],
    [root],calibration,{},'moves')[move.color];
  assert.equal(review.rating,null);
  assert.equal(review.ratingMoves.length,1);
  assert(review.ratingMoves[0].eligible);
  return review.ratingMoves[0];
}

export async function verifyReview(identity,config,search,rows,details) {
  let active;
  // Thin adapter from the app's analyse interface to the same pinned UCI
  // worker. Perform new searches for every tested choice, including the root.
  const adapter={
    identity,buildKey:'sf19lite',
    async setOptions(requested) {
      for (const [k,v] of Object.entries(requested)) assert.equal(config.options[k],v);
    },
    async analyse(fen,depth,count,history,progress,options) {
      assert.equal(fen,active.fen);
      assert.equal(history.initialFen,fen);
      assert.equal(count,1);
      assert(options.cold && options.requireExact);
      assert.deepEqual(options.budget,config.budget);
      const result=await search(active,options.searchMove);
      return {bestmove:result.choice,score:result.score};
    },
  };
  async function check(row,played) {
    active=row;
    const {fen}=row;
    const root=await analyseCalibratedPosition(adapter,{fen,history:{initialFen:fen,moves:[]},
      played,settings,calibration});
    assert(scoringEvidenceComplete([root],1,calibration));
    const actual=evidence(fen,played,root);
    const candidate=evidence(fen,played,shadow(fen,root,played));
    return {root,actual,candidate};
  }
  const outcomes=[];
  for (const [i,row] of rows.entries()) {
    const prior=details[i];
    assert.equal(prior.fen,row.fen);
    for (const move of prior.measured) {
      const {root,actual,candidate}=await check(row,move.choice);
      assert.equal(root.bestmove,prior.best.choice);
      assert.deepEqual(root.score,prior.best.score);
      assert.deepEqual(root.playedScore,move.score);
      assert.equal(actual.loss,move.loss);
      outcomes.push({group:row.group,kind:move.kind,before:actual.loss,after:candidate.loss});
    }
  }

  // A draw itself may give up a win. Nxa7 leaves insufficient material,
  // whereas Nb6# wins. Do not forgive every drawing move unconditionally.
  const fen='k1N5/n1K5/8/8/8/8/8/8 w - - 0 1';
  const b=new Chess(fen);
  b.move('c8a7');
  assert(b.isInsufficientMaterial());
  b.undo();
  b.move('c8b6');
  assert(b.isCheckmate());
  b.undo();
  const control=await check({fen,choices:b.moves({verbose:true}).map(m=>({move:m.lan}))},'c8a7');
  assert.equal(control.root.bestmove,'c8b6');
  assert.equal(control.candidate.loss,.5);
  const saves=outcomes.filter(r=>r.kind==='draw');
  const missed=outcomes.filter(r=>r.kind==='mate' && r.group!=='lost');
  const lost=outcomes.filter(r=>r.group==='lost');
  return {
    decisions:outcomes.length,
    savingPenalties:[saves.filter(r=>r.before>0).length,saves.filter(r=>r.after>0).length],
    missedStillPenalized:missed.filter(r=>r.after>0).length,
    unavoidableUnchanged:lost.filter(r=>r.before===r.after).length,
    winningAlternativeLoss:[control.actual.loss,control.candidate.loss],
  };
}
