import test from 'node:test';
import assert from 'node:assert/strict';
import {combine,repeats} from './pooled.mjs';

test('integer counts agree with the direct midrank including ties',()=>{
  const ref=[{first:1,second:2},{first:3,second:2},{first:1,second:5}];
  const {query,scores}=combine(ref);
  assert.deepEqual(scores,[100/3,175/3,175/3]);
  assert.equal(query(1,2).raw,50/3);
  assert.equal(query(3,2).raw,200/3);
  assert.deepEqual(query(2,2),{value:50,raw:100/3,shown:33});
});
test('opposite ranks can give an entirely tied reference',()=>{
  const {query,scores}=combine([{first:1,second:3},{first:3,second:1}]);
  assert.deepEqual(scores,[50,50]);
  assert.equal(query(3,1).shown,50);
  assert.equal(query(4,4).shown,100);
  assert.equal(query(0,0).shown,0);
});
test('each increase is monotone and an increasing rescale is irrelevant',()=>{
  const ref=Array.from({length:31},(_,i)=>({first:i,second:i%7}));
  const a=combine(ref),b=combine(ref.map(p=>({first:p.first**2,second:p.second+3})));
  for(let i=0;i<32;i++){
    assert.deepEqual(a.query(i,3),b.query(i*i,6));
    assert(a.query(i,3).raw<=a.query(i+1,3).raw);
    assert(a.query(i,3).raw<=a.query(i,4).raw);
  }
  assert.throws(()=>combine([]));
});
test('multiple matches can include different estimates',()=>{
  const game=(y,v,w)=>({y,peerHalf:{shown:w},next:{shown:v}});
  const t=repeats([{games:[game(1040,1050,1050),game(1100,1100,1150),game(1049,950,1050)]}],'next');
  assert.deepEqual(t,{match:2,exact:1,kept:1,twiceOrMore:1,allThree:0});
});
