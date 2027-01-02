import test from 'node:test';
import assert from 'node:assert/strict';
import {sensitivity,other,overlap,directionFlag} from './sensitivity.mjs';

const game=(adverse,n=20,facts={})=>({tactics:{adverse,n,rate:adverse/n,realized:0,...facts}});
test('one disputed event can eliminate a comparison without reversing its order',()=>{
  const t=sensitivity([game(0),game(1),game(0)]);
  assert(t.fragile&&t.tied&&t.removed&&t.switched&&!t.reversed);
});
test('a count change can reverse a narrow ordering at different game lengths',()=>{
  const t=sensitivity([game(1,10),game(1,20),game(2,30)]);
  assert(t.reversed&&t.fragile);
});
test('a robust ordered gap does not guarantee stable selection',()=>{
  const t=sensitivity([game(0),game(4,20,{realized:1}),game(2,10)]);
  assert(t.third&&t.switched&&t.realized&&t.lostExceptional&&!t.fragile&&!t.stable);
});
test('a stable choice can lose exceptional status',()=>{
  const t=sensitivity([game(0),game(5),game(2)]);
  assert(t.stable&&t.lostExceptional&&!t.fragile&&!t.realized);
});
test('originally ineligible histories may gain a comparison',()=>{
  assert(sensitivity([game(0),game(0),game(0)]).created);
  assert(!sensitivity([game(0,30),game(0,30),game(0,30)]).created);
});
test('mate and material comparisons need no rating or result',()=>{
  const games=[game(0,20,{offered:1}),game(2,20,{mate:1,realized:1}),game(0)];
  const t={...sensitivity(games),...other(games)};
  assert.deepEqual(t.mate,[games[1],games[0]]);
  assert.equal(overlap([t],'mate').opposite,1);assert.equal(overlap([t],'material').aligned,1);
});
test('all four cells need support and strict opposing signs',()=>{
  const pos={n:40,delta:.01},neg={n:40,delta:-.01};
  assert.equal(directionFlag([pos,pos],[neg,neg]),true);
  assert.equal(directionFlag([pos,pos],[neg,pos]),false);
  assert.equal(directionFlag([pos,pos],[neg,{n:39,delta:-1}]),null);
});
