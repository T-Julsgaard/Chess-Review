import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roleFor,bucket,choose,validate} from './panel.mjs';
test('general precedes extras and contributes no extra fit labels',()=>{
  assert.equal(bucket({general:2199},'below'),'general');
  assert.equal(bucket({general:2200},'below'),'below');
  const roles=(k,n)=>Array.from({length:n},(_,i)=>roleFor(k,i));
  assert.equal(roles('general',2200).filter(x=>x==='cal').length,1000);
  assert.equal(roles('general',2200).filter(x=>x==='test').length,1200);
  for(const k of ['below','lower'])assert.deepEqual(roles(k,5),['fit','fit','fit','test','test']);
});
test('reject role and side swaps on synthetic records',()=>{
  const id='synthetic';
  const g={id,players:[{id:'a',rating:700},{id:'b',rating:900}],role:'cal',sample:'general'};
  const i=choose(id);
  g.focal=g.players[i].id;g.stratum=i?'lower':'below';
  validate(g);
  assert.throws(()=>validate({...g,role:'fit'}));
  assert.throws(()=>validate({...g,focal:g.players[1-i].id}));
});
