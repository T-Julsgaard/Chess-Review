import test from 'node:test';
import assert from 'node:assert/strict';
import {firstThree} from './panel.mjs';
test('exact chronological prefixes, including boundaries',()=>{
  const a=Array.from({length:18},(_,i)=>i);
  assert.deepEqual(firstThree(a),[0,1,2,6,7,8,12,13,14]);
  assert.throws(()=>firstThree(a.slice(1)));
});
