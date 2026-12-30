import test from 'node:test';
import assert from 'node:assert/strict';
import {bucket,targets,validate} from './panel.mjs';

test('require six games with distinct opponents, one time control, clock order and fold',()=>{
  const games=[1,2,3,4,5,6].map(i=>({at:String(i),stratum:'lower',timeControl:'180+0',sourceMonth:'synthetic',
    fold:0,sample:'general',focal:'one',players:[{id:'one',rating:990+i*9},{id:'other'+i,rating:1000}]}));
  validate(games);
  for(const x of [{timeControl:'300+0'},{players:games[0].players},{at:'2'},{focal:'two'},{fold:1},{sample:'below'}])
    assert.throws(()=>validate([...games.slice(0,5),{...games[5],...x}]));
  assert.throws(()=>validate(games.slice(1)));
});
test('unstratified sample precedes every quota',()=>{
  for(const k of Object.keys(targets).slice(1)){
    assert.equal(bucket({general:targets.general-1},k),'general');
    assert.equal(bucket({general:targets.general},k),k);
  }
  assert.equal(targets.upper,0);
});
