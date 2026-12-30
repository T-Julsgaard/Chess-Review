import test from 'node:test';
import assert from 'node:assert/strict';
import {measure} from './loss.mjs';
const m=(best=.5,played=best)=>({best,played,legal:30,loss:best-played});
const crash=m(.35,.10),lost=m(.1);
test('drop at boundary stays full weight and later moves cannot change its prefix',()=>{
  const a=measure([m(),crash,...Array(5).fill(lost)]);
  assert(a.early);assert.equal(a.first.at,2);
  assert.equal(a.first.prefix,measure([m(),crash]).quality);
  assert.equal(a.discounted,5);
  assert(a.adjusted<a.quality);
  assert(!measure([m(),crash,...Array(4).fill(lost)]).early);
});
test('recovery ends an episode and a later crash starts a distinct one',()=>{
  const a=measure([lost,crash,lost,m(.15),m(.25),lost,crash,lost]);
  assert.equal(a.drops,2);assert.equal(a.discounted,2);
  assert.equal(a.firstDiscounted,1);assert(a.recovered);
});
test('no change without an eligible transition, discounts do not always penalize',()=>{
  const a=measure([m(.349,.1),lost,m(.35,.101),lost]);
  assert.equal(a.first,null);assert.equal(a.quality,a.adjusted);
  const b=measure([...Array(20).fill(m()),crash,m(.1,0)]);
  assert(!b.early);assert(b.adjusted>b.quality);
  assert.throws(()=>measure([]));assert.throws(()=>measure([m(NaN)]));
});
