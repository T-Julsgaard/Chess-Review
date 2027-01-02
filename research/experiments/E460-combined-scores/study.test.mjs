import assert from 'node:assert/strict';
import test from 'node:test';
import {display} from '../E285-engine-performance/performance.mjs';
import {mix,ranks,screen,smooth} from './blend.mjs';

test('sorted midranks give ties half credit and retain exact extremes',()=>{
  const rank=ranks([20,10,20,30]);
  assert.deepEqual([0,10,15,20,30,40].map(rank),[0,12.5,25,50,87.5,100]);
  assert.throws(()=>rank(NaN));
});
test('boundaries are continuous and monotone over integer headers',()=>{
  assert.deepEqual([600,800,900,1000,1200].map(smooth),[0,0,.5,1,1]);
  for(let i=800;i<=1000;i++)assert(smooth(i)-smooth(i-1)>=0&&smooth(i)-smooth(i-1)<.008);
});
test('combine before rounding and reproduce both endpoints exactly',()=>{
  assert.equal(mix(724,726,0),724);
  assert.equal(mix(724,726,1),726);
  assert.equal(display(mix(724,726,.5)),750);
  assert.throws(()=>mix(400,200,1.1));
});
test('a changing weight can reverse a strict agreement',()=>{
  assert(900>800&&1200>1150);
  assert(mix(900,1200,smooth(800))<mix(800,1150,smooth(1000)));
});
test('hold each intermediate subset separately and require actual lower gains',()=>{
  const cell=()=>({all:{delta:.01,n:40},incomplete:{delta:0,n:1},exceptional:{delta:0,n:1}});
  const g={below:cell(),lower:cell(),midLow:cell(),midHigh:cell()};
  assert(Object.values(screen(g)).every(Boolean));
  g.midHigh.incomplete.delta=-.01;
  assert.equal(screen(g).middle,false);
  g.lower.all.delta=0;
  assert.equal(screen(g).lower,false);
  g.below.all.n=0;
  assert.equal(screen(g).below,false);
});
