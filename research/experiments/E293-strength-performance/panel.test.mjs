import test from 'node:test';
import assert from 'node:assert/strict';
import {validate} from './panel.mjs';

test('reject duplicate opponents, nonchronological groups and switching time controls',()=>{
  const games=[1,2,3].map(i=>({at:String(i),stratum:'lower',timeControl:'180+0',sourceMonth:'synthetic',
    focal:'one',players:[{id:'one',rating:990+i*9},{id:'other'+i,rating:1000}]}));
  validate(games);
  for(const x of [{timeControl:'300+0'},{players:games[0].players},{at:'2'},{focal:'two'}])
    assert.throws(()=>validate([games[0],games[1],{...games[2],...x}]));
});
