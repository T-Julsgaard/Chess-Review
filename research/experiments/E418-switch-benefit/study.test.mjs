import test from 'node:test';
import assert from 'node:assert/strict';
import {solve as reference} from '../E413-rank-pace/ridge.mjs';
import {solve,predict} from './weighted.mjs';
import {opportunity,example,columns,nested,decisions} from './switch.mjs';
import {additional,policy,checks} from './score.mjs';

const base={B:1250,H:840,plain:1100,pace:1120,y:800,x:[2,4,0],timing:Array(12).fill(.3)};

test('weighted normal equations agree with row replication and unit-weight solver',()=>{
  const rows=Array.from({length:12},(_,i)=>({x:[i,i%3,1],target:(i%4)/5,weight:1+i%3}));
  const repeat=reference(rows.flatMap(r=>Array(r.weight).fill(r)),3);
  const a=solve(rows,3),b=solve(rows.map(r=>({...r,weight:r.weight*17})),3);
  for(const {x} of rows){
    assert(Math.abs(predict(a,x)-predict(repeat,x))<1e-10);
    assert(Math.abs(predict(b,x)-predict(repeat,x))<1e-10);
  }
  assert.deepEqual(solve(rows.map(r=>({...r,weight:1})),3),reference(rows,3));
  assert.throws(()=>solve([{x:[0],target:0,weight:0}],1));
});

test('both display comparisons are strict even when raw H is smaller',()=>{
  assert(opportunity(base,1100));
  assert(!opportunity({...base,H:1080},1100));
  assert(!opportunity({...base,B:845},1100));
  assert.deepEqual(columns(base,1100,'plain'),columns({...base,y:1700},1100,'plain'));
});

test('benefit is per point and protection charges the full drop again',()=>{
  const counts={lower:10,midLow:30};
  const positive=example(base,'plain','natural',240,counts);
  assert.equal(positive.weight,250);
  assert.equal(positive.target,1);
  const negative=example({...base,y:1100},'plain','protected',240,counts);
  assert.equal(negative.target,-2);
  assert.equal(negative.weight,250*(.5+240/360));
  assert.equal(example({...base,y:975},'plain','natural',240,counts).target,0);
});

test('ties retain the rank score and missing clocks use the plain rule',()=>{
  const v={...base,timing:null,pace:base.plain};
  const model={intercept:0,mean:Array(14).fill(0),sd:Array(14).fill(0),beta:Array(14).fill(0)};
  const fits={plain:{natural:model,protected:{...model,intercept:1}}};
  const decision=decisions(v,fits);
  assert.deepEqual(decision.pace,decision.plain);
  assert.equal(policy({...v,decision},'pace','natural'),v.plain);
  assert.equal(policy({...v,decision},'pace','protected'),v.H);
});

test('held changes cannot enter the switch training set through rank or scale',()=>{
  const rows=Array.from({length:180},(_,i)=>({...base,i,fold:i%5,cell:i%5,
    x:[i%7,i%3,i%9],B:1050+i,y:[600,915,1100,1450,1900,2100][i%6]+i%10,
    timing:i%11?Array(12).fill(i%13):null,pace:i%11?1120:1100}));
  const a=nested(rows,null,3);
  const b=nested(rows.map(r=>r.fold===2?{...r,y:2200-r.y}:r),null,3);
  assert.deepEqual(a.proof[2],b.proof[2]);
  assert(a.proof[2].inner.every(v=>!v.used.includes(2)&&!v.used.includes(v.j)));
  assert.throws(()=>nested(rows.map(r=>r.i===1?{...r,cell:0}:r),null,3));
});

test('risk rate uses all already-low players, including unchanged and ineligible ones',()=>{
  const rows=[{y:1200,pace:1100,value:1000},{y:1500,pace:1300,value:1300},{y:750,pace:1100,value:900}];
  const a=additional(rows,'pace',100);
  assert.equal(a.n,2);assert.equal(a.rate.mean,.5);assert.equal(a.harm.mean,50);
  assert.deepEqual(a,additional(rows,'pace',100));
  assert.equal(additional(rows.slice(-1),'pace').harm,null);
});

test('mean improvement can coexist with safety failures and regression vs rank',()=>{
  const table=Object.fromEntries(['below','lower','midLow','midHigh','upper','general','under2000'].map(b=>
    [b,{required:10,fromB:{gain:15,further:0,tie:0},fromR:{gain:1,further:0,tie:0}}]));
  table.general.fromR.tie=1;table.midHigh.fromR.gain=-1;
  const result=checks(table);
  assert(result.averages);assert.deepEqual(result.unsafe,['fromR']);
  assert.deepEqual(result.worseThanRank,['midHigh']);
});
