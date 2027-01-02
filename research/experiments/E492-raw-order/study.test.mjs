import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assign,audit,match,metrics} from './order.mjs';

const row=(B,original,closest,y,extra={})=>({B,forecasts:{original,closest},y,fold:0,clock:true,...extra});
const rows=[row(1003,801,800,1100),row(1001,807,1000,700),row(1002,809,900,900)];

test('sort the same displays by start, end or raw midpoint',()=>{
  const [a]=assign(rows);
  assert.deepEqual(a.map(r=>r.values.start),[1000,800,900]);
  assert.deepEqual(a.map(r=>r.values.end),[800,900,1000]);
  assert.deepEqual(a.map(r=>r.values.mid),[800,900,1000]);
  assert.deepEqual(a.map(r=>r.values),assign(rows.map(r=>({...r,y:2000-r.y})))[0].map(r=>r.values));
});
test('input order breaks exact ties without using the target',()=>{
  const [a,b]=assign([row(1001,801,1000,1200),row(1001,801,800,700)])[0];
  assert.equal(a.values.mid,800);
  assert.equal(b.values.mid,1000);
});
test('both endpoints, clock and fold separate the assignments',()=>{
  const p=rows[0],q=rows[1];
  const blocks=assign([p,{...q,fold:2},{...q,clock:false},{...q,B:1025},row(1001,825,1000,700)]);
  assert.equal(blocks.length,5);
  assert.equal(match(blocks).length,0);
  assert.equal(audit([]).supported,false);
});
test('accept the nearest eligible edge first and never reuse players',()=>{
  const a=match(assign(rows));
  assert.deepEqual(a.map(p=>p.map(t=>t.i)),[[1,2]]);
  const r=[row(1000,800,800,700),row(1012.5,812.5,1000,1100)];
  assert.equal(match(assign(r)).length,1);
  assert.equal(match(assign([r[0],{...r[1],B:1012.51}])).length,0);
  assert.equal(match(assign([r[0],row(1000,813,1000,700)])).length,0);
  assert.equal(match(assign([r[0],r[0]])).length,0);
});
test('audit reports points per player and both directions, including ties',()=>{
  const pair=(x,y)=>match(assign([row(1000,800,800,x),row(1000,800,1000,y)]))[0];
  const positive=pair(700,1100),negative=pair(1100,700),tie=pair(700,750);
  const a=audit([positive,negative,tie]);
  assert.deepEqual([a.wins,a.losses,a.ties,a.mean,a.further,a.swapped],[1,1,1,0,1,1]);
  assert.equal(a.supported,false);
  const b=audit(Array(100).fill(positive));
  assert.equal(b.mean,200);
  assert.deepEqual(b.limits,[200,200]);
  assert.equal(b.signal,true);
});
test('count unsafe cuts, fully removed helpful cuts and severe losses separately',()=>{
  const [a]=assign(rows);
  assert.deepEqual(metrics(a,'actual'),{gain:-100/3,further:1,cost:200,helpRemoved:1,severe:1});
  assert.equal(metrics(a,'start').gain,100);
});
test('disallow invalid proposals and keep upward changes fixed',()=>{
  assert.throws(()=>assign([row(1000,800,1050,900)]));
  assert.throws(()=>assign([row(1000,1100,1050,900)]));
  assert.equal(assign([row(1000,1100,1100,900)])[0][0].values.mid,1100);
});
