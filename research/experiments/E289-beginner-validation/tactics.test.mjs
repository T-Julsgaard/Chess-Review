import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {audit,inspect,gain} from './tactics.mjs';
function check(fen,from,to){
  const b=new Chess(fen),before=b.fen(),legal=b._moves();
  const x=inspect(b,legal,legal.find(r=>r.from===from&&r.to===to));
  assert.equal(b.fen(),before);
  return x;
}
test('legal capture and missed free queen, without mutating the board',()=>{
  const fen='7k/8/8/8/8/8/q7/R6K w - - 0 1';
  const taken=check(fen,112,96),missed=check(fen,112,113);
  assert(taken.taken&&!taken.adverse);assert(missed.missed&&missed.adverse);
});
test('recapturing an equal piece prevents clean material credit',()=>{
  const x=check('r6k/8/8/8/8/8/r7/R6K w - - 0 1',112,96);
  assert(!x.taken&&!x.missed&&!x.drop);
  assert.equal(gain({captured:'r',promotion:'q'}),13);
  assert.equal(gain({captured:'p'}),1);
});
test('detect avoidable loss, count simultaneous failures only once',()=>{
  const x=check('7k/8/8/8/8/8/q7/R6K w - - 0 1',119,118);
  assert(x.missed&&x.drop&&x.adverse);
});
test('mate taken, missed and avoidably allowed without an engine',()=>{
  const line=['f2f3','e7e5','g2g4','d8h4'];
  assert.equal(audit(Chess,line,'b').mate,1);
  assert.equal(audit(Chess,line,'w').offeredMate,1);
  assert.equal(audit(Chess,[...line.slice(0,3),'b8c6'],'b').missedMate,1);
  assert.throws(()=>audit(Chess,['a1a8'],'w'));
});
