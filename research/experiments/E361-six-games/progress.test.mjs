import test from 'node:test';
import assert from 'node:assert/strict';
import {describe} from './progress.mjs';

test('a progress snapshot never certifies process liveness or exit',()=>{
  const s={phase:'collection',workers:8,done:7,total:9,stats:{plies:17}};
  assert.equal(describe(s,false).state,'unconfirmed');
  assert.equal(describe(s,true).state,'pause requested');
  assert.equal(describe(s,false).workersAtUpdate,8);
  assert.equal(describe({...s,workers:0},false).state,'unconfirmed');
});
test('a pause needs a persistent request, drained workers and explicit acknowledgement',()=>{
  const s={phase:'paused',workers:0};
  assert.equal(describe(s,true).state,'pause acknowledged');
  assert.equal(describe(s,false).state,'unconfirmed');
  assert.equal(describe({...s,workers:1},true).state,'pause requested');
  assert.equal(describe({...s,phase:'failed'},true).state,'failed');
});
test('verification progress remains distinct from saved games',()=>{
  const s={phase:'rechecking raw proofs',workers:0,done:6645,verified:500};
  const r=describe(s,false);
  assert.equal(r.checked,500);
  assert.equal(r.checkpointed,6645);
  assert.equal(r.state,'unconfirmed');
  assert.equal(describe({...s,phase:'verified',verified:6645},false).state,'phase complete');
});
