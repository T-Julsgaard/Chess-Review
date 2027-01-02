import test from 'node:test';
import assert from 'node:assert/strict';
import {knots,interpolate,train,single,apply,crossfit} from './scale.mjs';
import {large,decide} from './metrics.mjs';
import {fit} from '../E413-rank-pace/assessment.mjs';
import {bands} from '../E386-order-scale/order.mjs';

test('independent sorting, tie pooling, interpolation and clamped tails',()=>{
  const table=knots([1,0,2,1],[1400,800,900,1100]);
  assert.deepEqual(table,{x:[0,1,2],y:[800,1000,1400]});
  assert.deepEqual([-1,0,.25,1,1.5,2,5].map(q=>interpolate(table,q)),[800,800,850,1000,1200,1400,1400]);
  assert.equal(interpolate(knots([0,0],[100,200]),0),150);
  assert.throws(()=>knots([0],[NaN]));
  assert.throws(()=>interpolate(table,NaN));
});

function fake(n=120,d=3){
  return Array.from({length:n},(_,i)=>({i,fold:i%5,cell:i%5,B:800+i*7,y:740+(17*i)%1100,
    x:Array.from({length:d},(_,j)=>(i+2*j)%13),timing:i%11?Array(12).fill(i%9):null}));
}

test('each value comes from an isolated query, even with hostile labels and reordered peers',()=>{
  const data=fake(),{bundle}=train(data.filter(r=>r.fold!==2),3);
  const held=data.filter(r=>r.fold===2),results=apply(bundle,held);
  for(const [j,row] of held.entries()){
    const altered={...row,y:-1,B:0,i:1000,fold:9};
    assert.deepEqual({i:row.i,...single(bundle,altered)},results[j]);
    assert.deepEqual(apply(bundle,[row]),[results[j]]);
  }
  assert.throws(()=>single(bundle,{x:held[0].x,timing:[]}));
});

test('missing clocks reuse both the plain rank and its conversion',()=>{
  const data=fake(),{bundle,proof}=train(data,3);
  assert.equal(proof.supported,109);
  const v=single(bundle,data[0]);
  assert.deepEqual(v.plain,v.pace);
  assert(v.pace.score>=807);
  assert.deepEqual(train(data.map(r=>r.timing?r:{...r,y:2,B:-5}),3).bundle,bundle);
});

test('outer and inner hashes reproduce the rank-only solver and exclude held cells',()=>{
  const rows=fake(80,190);
  const prior={proof:[0,1,2,3,4].map(k=>fit(rows,k).proof)};
  const {predictions,proof}=crossfit(rows,prior);
  assert.equal(predictions.length,80);
  for(const p of proof){
    assert.equal(p.inner.length,4);
    assert(p.inner.every(q=>q.k!==p.k));
  }
  assert.throws(()=>crossfit(rows,{proof:prior.proof.map(p=>({...p,pace:'bad'}))}));
});

test('a 100 point threshold counts improvements and harms separately',()=>{
  const rows=[{y:1400,B:1400,pace:1300},{y:900,B:1100,pace:1000},
    {y:800,B:900,pace:1000},{y:1100,B:1200,pace:1250}];
  const result=large(rows,100);
  assert.equal(result.further.count,1);
  assert.equal(result.better.count,1);
  assert.equal(result.worse.count,2);
  assert.deepEqual(result,large(rows,100));
});

test('ordering replication never implies safe release',()=>{
  const raw={groups:Object.fromEntries([...bands,'general'].map(b=>[b,{n:100,pace:{gain:{mean:5,lower:1}}}])),
    retained:false,unsafe:true,losses:[]};
  const v=decide(raw,raw,true);
  assert(v.transfer&&!v.pass&&!v.safe);
  raw.groups.midLow.pace.gain.mean=0;
  assert(!decide(raw,raw,true).transfer);
});
