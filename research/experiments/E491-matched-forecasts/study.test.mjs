import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze,partition,assign,verify} from './random.mjs';

const row=(y,closest,extra={})=>({B:1000,forecasts:{original:800,closest},y,clock:true,fold:1,...extra});
const pair=[row(1100,1000),row(700,800)];

test('group by both displays, fold and timing without conditioning on targets',()=>{
  const blocks=partition([...pair,row(975,975,{B:1014}),row(900,800,{B:1026}),
    row(950,800,{clock:false}),row(850,800,{fold:0}),row(700,800,{forecasts:{original:765,closest:800}})]);
  assert.deepEqual(blocks.map(g=>g.length),[3,1,1,1,1]);
});
test('assignment preserves multiplicity through successive shuffles',()=>{
  const order=[0,1,2,3],values=[1,1,3,7];
  for(let n=0;n<100;n++){
    assign(order,()=>((23*n)%100)/100);
    assert.deepEqual(order.map(i=>values[i]).sort(),values);
    assert.deepEqual([...order].sort(),[0,1,2,3]);
  }
});
test('two-player enumeration is exact across bands and includes self',()=>{
  const {general:g,below:b,midLow:m}=analyze(pair).table;
  assert.deepEqual(g.observed,{gain:100,further:0,cost:0,helpRemoved:0,severe:0});
  assert.deepEqual(g.expected,{gain:0,further:.5,cost:100,helpRemoved:.5,severe:.5});
  assert.equal(g.extra,100);
  assert.deepEqual(g.range,[-100,100]);
  assert(g.tail>.46&&g.tail<.54);
  assert.equal(g.supported,false);
  assert.equal(m.expected.gain,100);
  assert.equal(b.expected.gain,-100);
});
test('constant blocks keep their gain, singleton and increases never move',()=>{
  const rows=[row(1000,900),row(1200,900),row(800,800,{fold:3}),
    row(1500,1100,{forecasts:{original:1100,closest:1100}})];
  const result=analyze(rows,100),g=result.table.general;
  assert.deepEqual(result.counts,{singleton:2,constant:1,variable:0});
  assert.deepEqual(g.expected,g.observed);
  assert.deepEqual(g.range,[50,50]);
  assert.equal(g.tail,1);
  assert.equal(g.movableChanged,0);
  assert.equal(g.observed.cost,200);
});
test('adverse targeting and unchanged histograms can coexist',()=>{
  const rows=[row(1000,800),row(700,1000)];
  const result=analyze(rows,100);
  assert.equal(result.table.general.extra,-100);
  assert.deepEqual(result,analyze(rows,100));
});
test('large gains require the declared support and both safety criteria',()=>{
  const many=Array.from({length:100},()=>pair).flat();
  assert(analyze(many,100).table.general.signal);
  assert(!analyze(many.slice(2),100).table.general.signal);
  assert(!analyze(many.map(t=>t.y>1000?{...t,y:990}:t),100).table.general.signal);
});
test('invalid reassignment and inconsistent source metrics fail',()=>{
  for(const a of [799-50,1050,NaN])assert.throws(()=>partition([row(800,a)]));
  assert.throws(()=>partition([row(900,1000,{forecasts:{original:1200,closest:1150}})]));
  const result=analyze(pair,5);
  assert.throws(()=>verify(result,{below:{n:2}}),assert.AssertionError);
});
