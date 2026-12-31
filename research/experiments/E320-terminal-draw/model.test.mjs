// Artificial diagrams and scores only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {step,display,wilson} from './model.mjs';
const cp=(bestmove,w,d)=>({bestmove,score:{cp:0,wdl:[w,d,1000-w-d]}});
const mate=(bestmove,n)=>({bestmove,score:{mate:n}});
const defend='1k6/R7/2K5/1n6/8/8/8/8 b - - 0 1';

test('both legal draws normalized independently, original history advanced once',()=>{
  const b=new Chess(defend);
  const x=step(b,'b8a7',[cp('b5a7',5,992),cp('b8a7',4,992)],1);
  assert(x.bestDraw && x.playedDraw && x.baseline.loss>0);
  assert.equal(x.candidate.loss,0);
  const expected=new Chess(defend);
  expected.move('b8a7');
  assert.equal(b.fen(),expected.fen());
  assert.equal(b.undo().lan,'b8a7');
  assert.equal(b.fen(),defend);
});
test('a draw can be worse than an available win, including promotion',()=>{
  for(const [fen,win,draw] of [['k1N5/n1K5/8/8/8/8/8/8 w - - 0 1','c8b6','c8a7'],
    ['k7/7P/8/8/8/8/8/2K5 w - - 0 1','h7h8q','h7h8b']]) {
    const x=step(new Chess(fen),draw,[mate(win,2),cp(draw,4,994)],1);
    assert(!x.bestDraw && x.playedDraw);
    assert.equal(x.candidate.loss,.5);
  }
});
test('best draw, missed draw, top move and forced reply',()=>{
  const x=step(new Chess(defend),'b8c8',[cp('b5a7',5,992),mate('b8c8',-1)],1);
  assert(x.bestDraw && !x.playedDraw);
  assert.equal(x.candidate.loss,.5);
  const y=step(new Chess(defend),'b5a7',[cp('b5a7',5,992)],1);
  assert(y.candidate.top && y.candidate.loss===0 && y.candidate.bestExpected===.5);
  const z=step(new Chess('k7/R1K5/8/8/8/8/8/8 b - - 0 1'),'a8a7',[cp('a8a7',5,992)],1);
  assert(z.bestDraw && !z.candidate.eligible && z.candidate.loss===0);
});
test('nonterminal comparisons unchanged and malformed observations rejected',()=>{
  const x=step(new Chess(),'e2e4',[cp('d2d4',400,300),cp('e2e4',300,300)],1);
  assert.deepEqual(x.baseline,x.candidate);
  assert.throws(()=>step(new Chess(),'e2e4',[cp('e2e5',400,300)],1));
  assert.throws(()=>step(new Chess(),'e2e4',[cp('d2d4',400,300)],1));
});
test('50-point rounding and zero-event uncertainty',()=>{
  assert.deepEqual([null,-3,24.99,25,5010].map(display),[null,0,0,50,5000]);
  const z=wilson(0,1720);
  assert(z.lower===0 && z.upper>.002 && z.upper<.003);
});
