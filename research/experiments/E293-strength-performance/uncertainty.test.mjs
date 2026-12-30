import test from 'node:test';
import assert from 'node:assert/strict';
import {calibrate} from './uncertainty.mjs';

test('widths use predicted bands and cannot be fitted on the test or reference',()=>{
  const validation=Array.from({length:100},(_,i)=>({y:1000,role:'validation',sf19:{base:i<50?1000+i:1850}}));
  const model=calibrate(validation,'sf19');
  assert.equal(model.pooled,850);
  assert.deepEqual(model.bins.low,{n:50,half:39});
  assert.deepEqual(model.bins.middle,{n:0,half:850});
  for(const role of ['test','reference','train'])assert.throws(()=>calibrate([{...validation[0],role}],'sf19'));
});
