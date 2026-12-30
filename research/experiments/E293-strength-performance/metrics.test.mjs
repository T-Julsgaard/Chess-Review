import test from 'node:test';
import assert from 'node:assert/strict';
import {errors,interval,strength} from './strength.mjs';
import {contrast,performance,compare} from './performance.mjs';

const synthetic=(rate,x,rank,peer=rank)=>({rating:1200,outcome:0,tactics:{rate},
  sf19:{strength:x,plain:x,shipped:x,e284:.55,current:.55,moves:rank,peer,expanded:.5,fixed:peer,baseline:.5,contextRating:1200}});
test('single-game variation decomposes squared error, systematic bias remains',()=>{
  const g=[0,1,2].map(i=>synthetic(0,1300+100*i,.5));
  const x=errors(g,'sf19','strength');
  assert.equal(x.gain,0);
  assert.equal(x.three,200);
  assert.equal(x.first,100);
  assert(Math.abs(x.singleMSE-x.tripleMSE-x.spread)<1e-8);
  assert.equal(strength([g],'sf19',true).status,'unresolved');
  assert.equal(strength([g],'sf19',false).context.allSameInput,1);
});
test('contrast uses only rule audit and breaks ties by first pair',()=>{
  const g=[synthetic(.1,1000,.95),synthetic(.15,1400,.15),synthetic(.15,1250,.9)];
  assert.deepEqual(contrast(g),[g[0],g[1]]);
  assert.equal(compare([contrast(g)],'sf19','moves').both,1);
  assert.equal(performance([g],'sf19',true).moves.status,'unresolved');
  assert.equal(contrast([g[0],g[0],g[0]]),null);
  const a=performance(Array(80).fill(g),'sf19',true);
  assert.equal(a.moves.status,'pass');
  assert.equal(a.methods.e284.order,.5);
});
test('paired intervals treat the whole player as one unit',()=>{
  assert.equal(interval([]),null);
  assert.deepEqual(interval([1,1]),{players:2,gain:1,lower:1,upper:1});
  assert.deepEqual(interval([-1,1]),{players:2,gain:0,lower:-1,upper:1});
});
