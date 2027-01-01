import test from 'node:test';
import assert from 'node:assert/strict';
import {ridge,assign,observation,fitFold} from './risk.mjs';
import {cellStats,paired,changes} from './compare.mjs';
import {alignment,timed,history} from '../E349-time-evidence/timing.mjs';

test('standardized ridge has the analytic slope, clips and ignores constant features',()=>{
  const f=ridge([{x:[0,1],delta:-2},{x:[2,1],delta:30}],2);
  assert(Math.abs(f.predict([2,10])-(.5+.5/1.05))<1e-10);
  assert.equal(f.predict([-10,1]),0);assert.equal(f.predict([10,1]),1);
  assert.equal(f.predict([1,1]),.5);
});
test('equal displays and time control share a fold despite different raw scores',()=>{
  const rich=Object.fromEntries(Array.from({length:179},(_,i)=>['k'+i,i]));
  const obs=(B,H,c)=>observation(B,H,c,rich,[B,B,B]);
  const a=obs(1190,1010,'180+2'),b=obs(1201,987,'180+2');
  assert.equal(a.cell,b.cell);assert.equal(a.fold,b.fold);
  assert.notDeepEqual(a.x,b.x);
  assert.notEqual(a.cell,obs(1190,1010,'180+0').cell);
  delete rich.k1;rich.rating=1200;
  assert.throws(()=>obs(1190,1010,'180+2'));
});
test('held labels cannot change forecasts and splitting a cell is rejected',()=>{
  const people=Array.from({length:20},(_,i)=>({i,fold:i%5,cell:i%5,x:Array(13).fill(i),delta:i%3-1}));
  const forecasts=()=>fitFold(people,0,1).proof;
  const before=forecasts();
  people[0].delta=100;people[5].delta=-200;
  assert.deepEqual(forecasts(),before);
  people[1].cell=0;assert.throws(forecasts);
});
const example=[
  {i:0,fold:0,cell:'a',B:1200,H:1000,delta:200,y:1200,control:.5,pace:.9},
  {i:1,fold:0,cell:'a',B:1180,H:1000,delta:-200,y:950,control:.5,pace:.2},
  {i:2,fold:0,cell:'a',B:1190,H:1010,delta:-100,y:1050,control:.5,pace:.2},
  {i:3,fold:0,cell:'a',B:1200,H:1000,delta:0,y:1100,control:.5,pace:.5}
];
test('ties, exact ten-point boundaries, and a neutral outcome',()=>{
  const c=cellStats(example);
  assert.deepEqual(c.worse,[2,1,2,1]);assert.deepEqual(c.protected,c.worse);
  assert.deepEqual(c.close,[1,.5,1,0]);
  assert.equal(c.brier[0],4);assert.equal(c.brier[1],1);
  assert(Math.abs(c.brier[2]-.34)<1e-10);
});
test('cell resampling reproduces known contrast and flags missing support',()=>{
  const z=paired(example,100);
  assert.equal(z.worse.lower,.5);assert.equal(z.worse.upper,.5);
  assert(!z.worse.support);
  const a=paired([example[0]],100);
  assert.equal(a.close.lower,null);assert.equal(a.worse.gain,null);
});
test('corrupt timing disables the entire history and no one is scored with missing values',()=>{
  const decisions=[{ply:3,eligible:true,loss:0}];
  const valid=timed([60,60,57,51],4,'w','60+0',decisions);
  const invalid=timed([60,60,61,51],4,'w','60+0',decisions);
  assert.equal(history([valid,invalid,valid]).reason,'gain');
  assert.equal(Object.keys(history([valid,valid,valid]).general).length,12);
  assert.equal(alignment('1. e4 e5 {[%clk 0:01:00]}',[60,60],2,'w'),'alignment');
  const g=assign([example[0]],[[0,'gain']]);
  assert.equal(g.supported.length,0);assert.equal(g.invalid.gain,1);
  assert.throws(()=>assign([example[0]],[]));
});
test('risk threshold is inclusive and absent clocks leave B unchanged',()=>{
  const q=new Map([[0,{pace:.051}],[1,{pace:.05}]]);
  const v=changes(example,q,'pace',true);
  assert.equal(v.cuts,1);assert.equal(v.gain,50);
  assert.equal(v.further,0);assert.equal(v.worse,0);
});
