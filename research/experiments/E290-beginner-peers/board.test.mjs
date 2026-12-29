import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Chess} from '../../../lib/chess.js';
import {board,fit,predict} from './board.mjs';

const moves='d2d4 d7d5 g1f3 b8c6 c2c4 d5c4 e2e4 e7e5 f1c4 g8f6 e1g1 f8d6'.split(' ');
test('features depend on board moves and timing, with no clock leakage into plain',()=>{
  const a=board(Chess,moves,'180+2',null),b=board(Chess,moves,'180+2',moves.map((_,i)=>180-i));
  assert.deepEqual(a.w.rich,b.w.rich);
  assert(!a.b.complete&&b.b.complete);
  assert(a.w.rich.early_developed>0&&a.w.rich.early_kingWalk===0);
  assert(!Object.keys(a.w.rich).some(k=>/rating|target|result|outcome/i.test(k)));
  assert(Object.values(b.b.clock).every(Number.isFinite));
  assert.throws(()=>fit([{split:'test'}]));
  const index=Object.fromEntries(Object.keys(a.w.keys).map(k=>[k,{}]));
  const x=predict({index,plain:{constant:1200},timed:{constant:1000}},a.w);
  assert.equal(x.timed,x.plain);
});
