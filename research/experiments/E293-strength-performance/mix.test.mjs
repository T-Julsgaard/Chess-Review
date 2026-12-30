import test from 'node:test';
import assert from 'node:assert/strict';
import {standardize} from './mix.mjs';
test('standardization varies only reference composition and discloses missing cells',()=>{
  const short={n:17,y:750,peer:.9},long={...short,n:50,peer:.1};
  const v=standardize([short,long],[short,short,{...short,n:30}]);
  assert.deepEqual(v,{n:3,matched:2,thin:2,full:.5,rating:.5,both:0,actual:0,
    composition:-.5,residual:0,observedMinusFifth:-.2,expectedMinusFifth:-.2});
  assert.deepEqual(standardize([short],[long]),{n:1,matched:0});
});
