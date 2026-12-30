import test from 'node:test';
import assert from 'node:assert/strict';
import {cuts,evaluate} from './metrics.mjs';
import {interval} from './paired.mjs';

test('harm to already-low and exactly right estimates is distinct from crossings',()=>{
  const rows=[700,750,770,810,860].map(a=>({a,b:a-100,rating:750}));
  const r=cuts(rows,'a','b');
  assert.equal(r.atRisk,2);assert.equal(r.harmful,2);assert.equal(r.equal,1);
  assert.equal(r.crossings,2);assert.equal(r.helped,2);assert.equal(r.worse,3);
  assert.equal(r.harmPoints,260);assert.equal(r.maxHarm,100);
  assert.equal(cuts(rows,'a','b',true).harmful,3);
  assert.equal(cuts(rows,'a','a').zeroUpperPerCut,null);
  assert.throws(()=>cuts(rows,'a','missing'));
});

test('passing gains cannot hide an extra harmful cut, in either clock mode',()=>{
  const bands=['below','lower','midLow','midHigh','upper'];
  const rows=bands.flatMap((start,i)=>Array.from({length:i?30:50},()=>{
    const rating=[700,900,1100,1500,1900][i],base=rating+(i?-20:90),next=i?base:rating;
    return {start,rating,general:true,bound:rating,base,plain:base,protected:next,
      hidden:next,sensitivity:next,previous:next,previousPlain:next};
  }));
  assert.equal(evaluate(rows,bands).status,'pass');
  assert.equal(evaluate(rows.slice(0,-31),bands).status,'unresolved');
  for(const key of ['protected','hidden']){
    const bad=rows.map((r,i)=>i===80?{...r,[key]:r.base-50,previous:r.base-80,previousPlain:r.base-80}:r);
    const x=evaluate(bad,bands);
    assert.equal(x.status,'fail');
    assert.deepEqual(x.failures,[key==='hidden'?'hidden harmful':'guard harmful']);
  }
  const none=evaluate(rows.map(r=>({...r,protected:r.base,hidden:r.plain})),bands);
  assert.deepEqual(none.failures,['too few cuts','gain','no clocks']);
  assert.deepEqual(none.ci,interval(Array(50).fill(0)));
});
