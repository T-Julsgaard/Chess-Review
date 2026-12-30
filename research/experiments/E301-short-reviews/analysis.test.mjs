import assert from 'node:assert/strict';
import test from 'node:test';
import {episode} from './analysis.mjs';

test('a late opportunity is not erased by early loss',()=>{
  const rows=[[.45,.1],[.35,.25],[.10,.01],[.3,.08]].map(([bestExpected,loss],i)=>({bestExpected,loss,ply:i*2+1}));
  assert.deepEqual(episode(rows),{at:2,ply:3,later:2,low:1,highest:.3});
});
test('a missing signal and a small loss do not imply a drop',()=>{
  assert.equal(episode([]),null);
  assert.equal(episode([{bestExpected:.11,loss:.10}]),null);
  assert.equal(episode([{bestExpected:.5,loss:.2}]),null);
});
test('last move has no observable follow-up',()=>{
  assert.deepEqual(episode([{bestExpected:.6,loss:.6,ply:9}]),{at:1,ply:9,later:0,low:0,highest:null});
});
