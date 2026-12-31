import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,delta,summarize} from './metrics.mjs';

const cp=cp=>({cp}),mate=mate=>({mate});
const root=(score,bestmove='a1a2')=>({bestmove,score});
const run=(a,b)=>classify(b?[root(a,'a1b1'),root(b)]:[root(a)],'a1a2',{mateOnly:false});
test('screen retention includes a transition into decisive verification',()=>{
  const ordinary=run(cp(0)),decisive=run(cp(600)),soft=run(cp(0),cp(-30));
  assert.equal(ordinary.key,'ordinary');
  assert.equal(decisive.key,'decisive');
  assert(delta(ordinary,decisive).retained);
  assert(delta(soft,ordinary).entered);
  assert.equal(delta(ordinary,soft).reason,'loss');
  assert.equal(delta(decisive,run(cp(600),cp(598))).reason,'otherWin');
  assert.throws(()=>classify([root(cp(50))],'a2a3',{}));
});
test('overlapping failures have exactly one first reason and a fixed severity boundary',()=>{
  const a=run(cp(50));
  const b=delta(a,run(mate(2),mate(-4)));
  assert(b.failMate&&b.failFloor&&b.failLoss&&b.serious&&b.left);
  assert.equal(b.reason,'mate');
  assert(delta(a,run(cp(-150))).serious);
  assert(!delta(a,run(cp(-149))).serious);
  const c=delta(run(cp(10),cp(-20)),run(cp(-200)));
  assert(!c.serious&&!c.left);
  const stats=summarize([b,delta(a,run(cp(0))),c].map((r,index)=>({...r,index,stationary:true,accepted:false})));
  assert.equal(stats.ordinary.all.people,1);
  assert.equal(stats.ordinary.all.left,1);
  assert.equal(stats.ordinary.declined.retained,1);
  assert.equal(stats.near.all.n,1);
});
