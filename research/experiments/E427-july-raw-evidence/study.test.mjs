import test from 'node:test';
import assert from 'node:assert/strict';
import '../E426-raw-evidence/study.test.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {join,evidence} from './sample.mjs';

const r={B:1200,H:975,y:1100,fold:2,plain:1300,pace:1250};
const decision={plain:{protected:0},pace:{protected:1}};
const source={sample:'general',gameY:[980,1020,1100],direct:[1500,1000,1100]};
const expected=digest([{...r,decision}]);
function sample(s=source,d=decision){
  return join([{i:1,...r}],[d],[{sample:'supplement'},s],expected);
}
test('recover the median by verified source index without modifying observations',()=>{
  const result=sample();
  assert.equal(result[0].median,1100);
  assert.deepEqual(source.direct,[1500,1000,1100]);
});
test('reject supplemental, misaligned and altered forecasts',()=>{
  assert.throws(()=>sample({...source,sample:'supplement'}));
  assert.throws(()=>sample({...source,direct:[1500,1100,1100]}));
  assert.throws(()=>sample({...source,gameY:[970,1000,1105]}));
  assert.throws(()=>sample(source,{...decision,pace:{protected:0}}));
});
test('all strict timed lower limits must pass',()=>{
  const gate=(a,b,c,ok)=>evidence({pace:{comparisons:{strict:{disjoint:{signals:{R:{
    order:{lower:a},choice:{lower:b},extra:{lower:c},evidence:ok
  }}}}}}});
  assert(gate(.51,.52,.01,true));
  assert(!gate(.51,.52,0,false));
  assert(!gate(.5,.52,1,false));
  assert(!gate(.51,.5,1,false));
  assert.throws(()=>gate(.51,.5,1,true));
});
