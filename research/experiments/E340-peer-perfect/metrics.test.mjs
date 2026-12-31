import test from 'node:test';
import assert from 'node:assert/strict';
import {summary,contrast} from './metrics.mjs';
test('do not conflate a missing contextual result with a recorded rating',()=>{
  const a=summary([null,1200,900,1250,1500],1200);
  assert.deepEqual(a,{n:4,missing:1,min:900,max:1500,median:1225,below:1,equal:1,above:2,large:1});
  assert.equal(summary([null],1500).median,null);
  assert.throws(()=>summary([1901]));
});
test('include current SF19 even if other peer pools lack support',()=>{
  const base={shipped:1800,fiveSoft:1600,fresh:1650,rms:1550};
  const b=contrast([base,{shipped:1700,fiveSoft:null,fresh:null,rms:null}],1500);
  assert.equal(b.scores.shipped.n,2);
  assert.equal(b.scores.rms.n,1);
  assert.deepEqual(b.paired,{lower:1,higher:0,same:0,missing:1});
  assert.throws(()=>contrast([{...base,shipped:null}],1500));
  assert.throws(()=>contrast([{...base,rms:null}],1500));
});
