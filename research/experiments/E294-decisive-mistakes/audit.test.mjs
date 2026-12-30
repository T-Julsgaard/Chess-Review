import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {audit} from './audit.mjs';
import {audit as original} from '../E289-beginner-validation/tactics.mjs';
import {indices} from './legal.mjs';
test('observed capture requires actual reply, tactical rate stays frozen',()=>{
  const moves=['e2e4','e7e5','d1h5','b8c6','h5g6'];
  const ignored=audit(Chess,[...moves,'g8f6'],'w');
  const played=audit(Chess,[...moves,'h7g6'],'w');
  assert.equal(ignored.realized,0);assert.equal(played.realized,1);
  assert.equal(played.rate,original(Chess,moves,'w').rate);
  assert.equal(audit(Chess,moves,'w').realized,0);
  assert.throws(()=>audit(Chess,[...moves,'h7h2'],'w'));
});
test('legal audit includes missed and offered mates without engine data',()=>{
  const moves=['f2f3','e7e5','g2g4','d8h4'];
  assert.equal(audit(Chess,moves,'w').offered,1);
  assert.equal(audit(Chess,moves,'b').mate,1);
  assert.equal(audit(Chess,[...moves.slice(0,3),'b8c6'],'b').missed,1);
  assert.deepEqual(indices(Chess,{moves,decisionCounts:{w:2,b:2}}).w.map(x=>x.ply),[0,2]);
});
