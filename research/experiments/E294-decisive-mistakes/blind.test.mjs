import test from 'node:test';
import assert from 'node:assert/strict';
import {schedule,select} from './blind.mjs';

test('blind pairing uses side-relative outcome only and no model fields',()=>{
  const games=Array.from({length:11},(_,i)=>['w','b','b'].map((color,j)=>({
    focal:i,players:[{id:i,color}],timeControl:'180+0',result:['1-0','1-0','0-1'][j]}))).flat();
  const x=select(games);
  assert.equal(x.eligible,11);assert.equal(x.chosen.length,10);
  assert(x.chosen.every(([a,b])=>a%3===0&&b===a+2));
  games[2].result='1/2-1/2';assert.equal(select(games).eligible,10);
  games[2].focal=42;assert.throws(()=>select(games));
});
test('three independent presentations, complete blocks and deterministic coordinator mapping',()=>{
  const a=schedule(200);assert.deepEqual(a,schedule(200));assert.equal(a.length,60);
  for(const order of [0,1,2]){
    const x=a.filter(b=>b.order===order).flatMap(b=>b.assignments);
    assert.equal(new Set(x.map(r=>r.id)).size,200);
    assert(x.some(r=>r.flip)&&x.some(r=>!r.flip));
  }
  assert.throws(()=>schedule(99));
});
