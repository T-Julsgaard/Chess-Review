import assert from 'node:assert/strict';
import test from 'node:test';
import {save,predict,bins} from './frozen.mjs';
import {ridge} from '../E404-pace-risk/risk.mjs';
import {paired,changes} from '../E404-pace-risk/compare.mjs';

test('serialized June coefficients exactly match the earlier risk solver on new inputs',()=>{
  const train=Array.from({length:45},(_,i)=>({x:[i,i%6,1,2*i],delta:i%3===0?1:-1}));
  for(const d of [2,4]){
    const f=ridge(train,d),raw=save(train,d);
    assert.equal(f.proof,raw.proof);
    const model=JSON.parse(JSON.stringify(raw.model));
    for(let i=-5;i<60;i++){
      const values=[i,5.2,0,29];
      assert.equal(predict(model,values),f.predict(values));
    }
    assert.throws(()=>predict(model,[5]));
  }
});
test('fixed calibration bins account for exact edges and every outcome',()=>{
  const rows=[0,.05,.1,.25,.5,.75,.9,1].map((pace,i)=>({pace,delta:i-2}));
  const output=bins(rows,'pace');
  assert.deepEqual(output.map(r=>r.n),[2,1,1,1,1,2]);
  assert.deepEqual(output.map(r=>r.worse),[0,0,1,1,1,2]);
  assert.equal(bins([],'pace')[0].mean,null);
});
test('cell order uses the locked predictions without consulting ratings for selection',()=>{
  const rows=[{i:0,cell:'a',fold:1,B:1200,H:975,y:1200,delta:200,control:.6,pace:.9},
    {i:1,cell:'a',fold:1,B:1200,H:975,y:925,delta:-200,control:.7,pace:.05}];
  const risk=new Map(rows.map(r=>[r.i,r]));
  assert.equal(paired(rows,100).worse.gain,1);
  assert.equal(changes(rows,risk,'pace',true).cuts,1);
  rows[1].y=1300;
  assert.equal(changes(rows,risk,'pace',true).further,1);
});
