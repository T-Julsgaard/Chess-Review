import test from 'node:test';
import assert from 'node:assert/strict';
import {choose,bucket,validate,targets} from './panel.mjs';

test('general comes first, independent of rating band',()=>{
  const q={general:0};
  assert.equal(bucket(q,'lower'),'general');
  q.general=targets.general;
  assert.equal(bucket(q,'below'),'below');
  assert.equal(Object.values(targets).reduce((a,b)=>a+b),4300);
});
test('the game selects the focal side before checking its band',()=>{
  const players=[{id:'one',rating:780},{id:'two',rating:810}];
  const id='example',i=choose(id);
  assert([0,1].includes(i));
  const g={id,players,focal:players[i].id,stratum:i?'lower':'below'};
  validate(g);
  assert.throws(()=>validate({...g,focal:players[1-i].id}));
  assert.throws(()=>validate({...g,stratum:'upper'}));
});
