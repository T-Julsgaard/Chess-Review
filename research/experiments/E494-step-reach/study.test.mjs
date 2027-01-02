import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,assign,breakdown,gates} from './reach.mjs';

const row=(S,T,y=1200)=>({B:1250,R:1200,H:1000,S,T,y});
const rows=[row(1000,1150),row(1000,1200,1000),row(1200,1150),row(1200,1000,1000),
  row(1000,1000),row(1200,1200)];

test('disjoint action bits and fixed endpoints',()=>{
  assert.deepEqual(rows.map(action),[1,2,4,8,0,0]);
  for(const r of rows){
    assert.equal(assign(r,0),r.S);
    assert.equal(assign(r,15),r.T);
    assert.equal(assign({...r,y:2600},3),assign(r,3));
  }
});
test('only previous switches can decrease under mask three',()=>{
  assert.deepEqual(rows.map(t=>assign(t,3)),[1150,1200,1200,1200,1000,1200]);
  assert.deepEqual(rows.map(t=>assign(t,12)),[1000,1000,1150,1000,1000,1200]);
});
test('reject invalid displays, actions and masks',()=>{
  assert.throws(()=>action(row(1200,1199)));
  assert.throws(()=>action(row(1000,950)));
  assert.throws(()=>action(row(1150,1200)));
  assert.throws(()=>assign(rows[0],16));
});
test('count already-low estimates and gains independently',()=>{
  const a=breakdown(rows,true);
  assert.deepEqual([1,2,4,8].map(b=>a[b].total),[150,-200,-50,200]);
  assert.equal(a[1].prior,1);
  assert.equal(a[1].after,1);
  assert.equal(a[4].prior,0);
  assert.equal(a[4].after,1);
  assert.equal(a[2].hurt,1);
  assert.equal(a[8].helped,1);
  assert.equal(a[1].gain,25);
});
test('rounded cuts need not start below the exact rating on both scales',()=>{
  const a=[{...row(1200,1150,1200),R:1201,S:1201}];
  assert.equal(breakdown(a,true)[4].after,1);
  assert.equal(breakdown(a,false)[4].after,0);
});
test('gates accumulate across both scales before checking support',()=>{
  const scale=()=>({evidence:Array.from({length:16},(_,i)=>({check:{
    retained:i<5,averages:i<4,worseThanRank:i===3?['midLow']:[],unsafe:i===2?['fromR']:[]
  }}))});
  const v={grid:scale(),raw:scale()};
  v.raw.evidence[0].check.retained=false;
  assert.deepEqual(gates(v,['below']),{retained:[1,2,3,4],averages:[1,2,3],intermediate:[1,2],safe:[1],pass:[]});
  assert.deepEqual(gates(v,[]).pass,[1]);
});
