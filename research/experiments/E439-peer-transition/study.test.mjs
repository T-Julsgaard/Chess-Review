import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classify,match,align,audit} from './transition.mjs';

test('full beginner comparison through 1000 and original rule from 1400',()=>{
  const check=y=>classify({y,base:[.04,.04],beginner:[.25,.25]},-1);
  assert.deepEqual([799,999,1000,1001,1399,1400,2400].map(check),[0,0,0,0,-1,-1,-1]);
});
test('both scales required at the exact boundary',()=>{
  const x={base:[.04,.02],beginner:[.16,.18],y:1200};
  assert.equal(classify(x,-1),-1);
  const a={...x,beginner:[.16,.181]};
  assert.equal(classify(a,-1),0);assert.equal(classify(a,-1,true),-1);
});
test('never creates a low or alters positive or unsupported games',()=>{
  const x={base:[.06,.02],beginner:[.01,.01],y:900};
  for(const old of [0,1])assert.equal(classify(x,old),old);
  assert.equal(classify({...x,base:[null,.1]},null),null);
  assert.throws(()=>classify({...x,beginner:[null,.1]},-1));
});
test('tied scores share the same flag, independent of order',()=>{
  const a=[.1,.03,.01,.03];
  assert.deepEqual(match(a,2),[0,.5,1,.5]);
  assert.deepEqual(match(a.slice().reverse(),2).reverse(),match(a,2));
  assert.deepEqual(match(a,0),[0,0,0,0]);assert.deepEqual(match(a,4),[1,1,1,1]);
  assert.deepEqual(match([],0),[]);assert.throws(()=>match([0],2));
});
test('a volume control ranks worst joint percentile and excludes missing games',()=>{
  const game=(base,raw,t)=>({extra:{base},legacy:{raw},transition:{raw:t}});
  const games=[game([.01,.08],-1,-1),game([.06,.06],-1,0),game([null,null],null,null)];
  assert.deepEqual(align(games),{n:1,total:2,fractional:0});
  assert.deepEqual(games.map(g=>g.matched),[0,1,0]);
});
test('empty contrasts contribute no false success',()=>{
  const a=audit([],'all');
  assert.equal(a.clean.pairs,0);assert.equal(a.other.counts.matched.rate,null);
})
