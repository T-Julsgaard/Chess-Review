import test from 'node:test';
import assert from 'node:assert/strict';
import {sequence,guardOffset,forecast} from './model.mjs';

test('loss spacing, streaks and recovery depend on order',()=>{
  const move=(loss,bestExpected=.5)=>({loss,bestExpected,cpLoss:loss*1000});
  const m=[move(.2),move(.3),move(.4,1),move(0),move(0),move(0)];
  const x=sequence(m);
  assert.equal(x.second,.3);assert.equal(x.third,.2);assert.equal(x.repeatErrors,1/10);
  assert.equal(x.steady,.1);assert.equal(x.recoveries,.5);
  assert.equal(sequence([m[0],...m.slice(3),m[1],m[2]]).repeatErrors,0);
});
test('upper order statistic conservatively rounds up and never increases the estimate',()=>{
  const x=Array.from({length:40},(_,i)=>i);
  assert.equal(guardOffset(x),38);assert.equal(guardOffset(x.map(v=>-v)),0);
  assert.throws(()=>guardOffset(x.slice(0,10)));
  const model={tree:{constant:700},offset:300};
  const f=shipped=>forecast(model,{base:1100,shipped});
  assert.equal(f(1500).guard,1000);assert.equal(f(600).guard,600);
});
test('unlisted labels and identity cannot alter forecast',()=>{
  const model={tree:{source:'rich',names:['second'],impute:{},initial:950,
    trees:[{name:'second',cut:.1,left:{value:300},right:{value:-100}}]},offset:200};
  const x={base:1250,shipped:1100,second:.2};
  assert.deepEqual(forecast(model,x),forecast(model,{...x,rating:2400,opponent:960,gap:200,id:'test',result:1}));
});
