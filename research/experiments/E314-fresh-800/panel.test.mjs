import test from 'node:test';
import assert from 'node:assert/strict';
import {bucket,targets,validate} from './panel.mjs';

test('require three games with distinct opponents, one time control, clock order and fold',()=>{
  const games=[1,2,3].map(i=>({at:String(i),stratum:'lower',timeControl:'180+0',sourceMonth:'synthetic',
    fold:0,sample:'lower',focal:'one',players:[{id:'one',rating:990+i*9},{id:'other'+i,rating:1000}]}));
  validate(games);
  for(const x of [{timeControl:'300+0'},{players:games[0].players},{at:'2'},{focal:'two'},{fold:1},{sample:'below'}])
    assert.throws(()=>validate([...games.slice(0,2),{...games[2],...x}]));
  assert.throws(()=>validate(games.slice(1)));
});
test('only starting ratings in the target band',()=>{
  assert.equal(bucket({},'lower'),'lower');
  assert.equal(targets.lower,720);
  for(const k of ['below','general','midLow','midHigh','upper'])assert.throws(()=>bucket({},k));
});
