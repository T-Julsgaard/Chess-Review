import assert from 'node:assert/strict';
import test from 'node:test';
import {choice,labels,weights,alternate,report} from './highs.mjs';
const decide=(global,joint)=>choice({global,joint});
const game=(adverse,n)=>({n,adverse,rate:adverse/n});
test('only neutral games may gain a high and a conflicting low cannot be replaced',()=>{
  assert.equal(decide(.1,.99).final,-1);
  assert.equal(decide(.9,.01).final,1);
  assert.equal(decide(.89,.9).added,true);
  assert.equal(decide(.11,.899).added,false);
  assert.throws(()=>decide(null,.95));
});
test('control holds added mass exactly without using tactical outcomes to break ties',()=>{
  const a=[decide(.9,.8),decide(.8,.7),decide(.8,.95),decide(.1,.95)];
  assert.deepEqual(weights(a),[0,.5,.5,0]);
  assert.deepEqual(weights([a[0],a[1],a[3]]),[0,0,0]);
});
test('standalone evidence is independent of the two prior games',()=>{
  const clean=game(0,20),loss=game(2,20);
  assert(labels([loss,loss,clean]).clean);
  assert(!labels([loss,loss,game(0,19)]).clean);
  const v=labels([game(4,20),game(5,20),loss]);
  assert(v.adverse&&v.bothRight&&v.right);
  assert(labels([clean,clean,loss]).adverse);
  assert(!labels([loss,loss,game(1,10)]).adverse);
});
test('compare every other prior in the cell with the same third game',()=>{
  const v={prior:.2,rate:.05};
  const cell=[v,{prior:.1},{prior:.05},{prior:0}];
  assert.deepEqual(alternate(v,cell),{expectedRight:1/3,expectedWrong:1/3});
  assert.throws(()=>alternate(v,[v]));
});
test('protecting every flag does not excuse a new wrong-direction high',()=>{
  const rows=[decide(.9,.1),decide(.6,.95),decide(.01,.95)];
  const data=rows.map((v,i)=>({...v,...labels([game(0,20),game(0,20),game(i,20)]),weight:i===1?1:0}));
  Object.assign(data[1],alternate(data[1],data));
  const result=report(data);
  assert.equal(result.conflict.n,1);assert.equal(result.missed.n,1);
  assert.equal(result.after.n,2);assert.equal(result.low.n,1);
  assert.equal(result.low.right,1);assert.equal(result.low.wrong,0);
  assert.equal(result.low.bothRight,1);assert.equal(result.low.bothWrong,0);
  assert.equal(result.low.adverse,1);assert.equal(result.conflict.wrong,1);
  assert.equal(result.added.wrong,1);assert.equal(result.pass,false);
  const improved={...decide(.01,.05),...labels([game(2,20),game(2,20),game(0,20)]),weight:0};
  const low=report([improved]);
  assert.equal(low.lowJoint.wrong,1);assert.equal(low.low.bothWrong,1);
  assert.equal(low.lowJoint.clean,1);assert.equal(low.low.right,0);
  data[2].final=1;
  assert.throws(()=>report(data));
});
