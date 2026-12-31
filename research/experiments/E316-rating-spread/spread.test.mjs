import test from 'node:test';
import assert from 'node:assert/strict';
import {scale,adjust,summarize} from './spread.mjs';

test('spread matching preserves order and ignores the target at prediction',()=>{
  const rows=[1,2,3].map(x=>({rating:400*x,values:{direct:100*x+600,base:900,shipped:1000}}));
  const m=scale(rows);
  assert.equal(m.factor,4);assert.equal(adjust(m,750),600);
  assert.equal(summarize(rows,3).rating,400);
  assert.equal(summarize(rows,3).values.direct,800);
  assert.equal(summarize(rows,1).values.direct,700);
  assert.throws(()=>scale([rows[0],rows[0]]));
});
