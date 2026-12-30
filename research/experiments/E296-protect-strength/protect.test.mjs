import test from 'node:test';
import assert from 'node:assert/strict';
import {onlyMoves} from './board.mjs';
import {upper,protect,predict,recorded} from './protect.mjs';

test('60 nearest calibration players include ties and use the registered order statistic',()=>{
  const a=Array.from({length:60},(_,i)=>({signal:1000,rating:1000+i}));
  assert.deepEqual(upper(a,900),{value:954,count:60,radius:100});
  assert.equal(upper(a,900,.75).value,945);
  assert.equal(upper([...a,{signal:799,rating:500}],900).count,60);
  assert.equal(upper([...a,{signal:800,rating:500}],900).count,61);
  assert.throws(()=>upper(a.slice(1),900));
});
test('insufficient room, no deduction, cap, abstention and boundary',()=>{
  assert.equal(protect(1000,970,800,921),1000);
  assert.equal(protect(1000,970,800,920),950);
  assert.equal(protect(1000,1050,800,500),900);
  assert.equal(protect(1000,1050,975,400),1000);
  assert.equal(protect(1000,1050,900,1100),1000);
  assert.throws(()=>protect(1000,1000,900,NaN));
});
test('rating and result cannot enter the moves-only decision or change recorded strength',()=>{
  const g={moves:['e2e4'],timeControl:'180+0',focal:'x',players:[{color:'w',id:'x',rating:900}],result:'1-0'};
  assert.deepEqual(onlyMoves([g]),[{moves:['e2e4'],timeControl:'180+0',color:'w'}]);
  const a=Array(3).fill({strength:1000,plain:990,extraPlain:900,extra:910});
  const args=[{value:950},{value:900}];
  const r=predict(a,...args);
  assert.equal(r.protected,1000);assert.equal(r.sensitivity,910);
  assert.deepEqual(predict(a.map(x=>({...x,rating:900,result:1})),...args),r);
  for(const p of [null,0,.5,1])for(const rating of [null,400,1234,3200])
    assert.equal(recorded(rating,p).recordedStrength,rating);
});
