import test from 'node:test';
import assert from 'node:assert/strict';
import {choose,bucket,validate,targets} from './panel.mjs';
test('no general or substitute cases',()=>{
  assert.equal(bucket({},'below'),'below');
  assert.throws(()=>bucket({},'lower'));
  assert.deepEqual(targets,{below:1600});
});
test('a different opponent cannot make a selected side eligible',()=>{
  const id='example',i=choose(id);
  const players=[{id:'one',rating:780},{id:'two',rating:790}];
  const g={id,players,focal:players[i].id,stratum:'below'};
  validate(g);
  assert.throws(()=>validate({...g,focal:players[1-i].id}));
  players[i].rating=800;
  assert.throws(()=>validate(g));
  assert.throws(()=>validate({...g,stratum:'lower'}));
});
