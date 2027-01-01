import assert from 'node:assert/strict';
import {movesOnlyRating} from '../../../lib/public-scoring.js';
import {inputs,predict} from '../E283-performance-review/candidate.mjs';
import {apply} from '../E284-high-ratings/candidate.mjs';
import {card} from '../E285-engine-performance/performance.mjs';
import {board} from '../E290-beginner-peers/board.mjs';
import {observations,forecast,sequence} from '../E315-moves-recognition/model.mjs';
import {band,intervention} from '../E341-move-response/metrics.mjs';
import {decompose} from '../E348-response-attribution/attribute.mjs';

// The E284 board estimate stays fixed. Its style-adjusted output can
// change via the separate E283 prior. Both are evaluated clock-free.
function vector(models,style,time,moves,pairs){
  const {e3,e4,single,cal}=models;
  const input=inputs(moves,pairs,time,null);
  assert(!input.complete&&!style.complete);
  const adjusted=apply(e4,style,predict(e3.sf19,input));
  assert(!adjusted.used);
  const base=adjusted.candidate,shipped=movesOnlyRating(moves,cal.movesOnly.sf19.model);
  const changes=sequence(moves);
  const rich={base,shipped,...changes,...Object.fromEntries(
    Object.entries(style.rich).map(([k,v])=>['board_'+k,v])),...input.rich};
  const {direct}=forecast(single,rich);
  return {rich,keys:Object.keys(changes),independent:adjusted.independent,scores:{direct,base,shipped}};
}

export function rescore(Chess,models,g,color,packed,control,project){
  const {moves,pairs}=observations(Chess,g.moves,packed,color,models.cal.quality);
  const n=moves.length,y=control.y;
  assert.equal(n,g.decisionCounts[color]);
  assert.equal(n,control.q[0].n);
  const style=board(Chess,g.moves,g.timeControl,null)[color];
  const a=vector(models,style,g.timeControl,moves,pairs);
  // JSON encodes both signs of zero identically. All other differences
  // in the 118 fields, even at floating point precision, must fail.
  const saved=control.x.single[0];
  assert.equal(Object.keys(saved).length,118);
  assert.deepEqual(Object.keys(a.rich),Object.keys(saved));
  for(const name of Object.keys(saved))assert(a.rich[name]===saved[name],name);
  assert.equal(a.scores.direct,control.direct[0]);
  const result={y,n,w:control.weight,band:band(y),before:{...a.scores,...project(a.rich)}};
  const {decisions}=card(moves,pairs,models.cal.quality.outcome);
  const fixed=intervention(moves,pairs,decisions.map(d=>d.loss));
  if(!fixed)return result;
  const b=vector(models,style,g.timeControl,fixed.moves,fixed.pairs);
  assert.equal(a.independent,b.independent);
  assert.deepEqual(a.keys,b.keys);
  const explain=decompose(models.single.tree,a.rich,b.rich,a.keys);
  assert.equal(explain.raw.before,a.scores.direct);
  assert.equal(explain.raw.after,b.scores.direct);
  const m=moves[fixed.i];
  return {...result,loss:fixed.loss,flat:m.loss===0,clean:m.quality===100,zero:m.bestExpected===0,
    after:{...b.scores,...project(b.rich)},explain};
}
