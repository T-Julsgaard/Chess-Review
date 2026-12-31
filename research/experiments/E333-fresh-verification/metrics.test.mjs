import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,compare,net} from './metrics.mjs';

test('pilot covers the ordered panel without repetition',()=>{
  assert.equal(sample(24).size,24);
  assert.equal(sample(1021).size,24);
  assert.throws(()=>sample(23));
});
const row=(index,from='ordinary',middle='near',final='near')=>({index,from,middle,final,
  top:true,under:index<27,general:true,voluntary:true,proof:[{key:'root',recovered:false}]});
test('paired uncertainty groups multiple moves and games from the same person',()=>{
  const a=net([row(0),row(1),row(2,'near','ordinary','near'),row(3)]);
  assert.deepEqual(a,{n:2,total:2,mean:1,lower:1,upper:1});
  assert.throws(()=>net([row(0),row(1)]));
});
test('shared queries still count per game and a narrow gain alone cannot pass',()=>{
  const set=Array.from({length:12},(_,i)=>row(3*i));
  const a=compare(set,300,10000);
  assert.equal(a.cost.wide.queries,12);assert.equal(a.primary.under.n,9);
  assert(a.primary.pass);
  const b=compare(set.map((r,i)=>i<8?{...r,middle:r.from}:r),300,10000);
  assert.equal(b.primary.under.lower,0);
  assert(!b.primary.pass);
});
