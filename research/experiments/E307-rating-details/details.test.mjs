import test from 'node:test';
import assert from 'node:assert/strict';
import {headline} from './dialog.mjs';
import {matrix} from './check.mjs';

test('overview separates the method and never turns agreement into a grade',()=>{
  const d={first:30,total:30,estimate:2900,method:'moves',state:'exact'};
  assert.deepEqual(headline(d),{value:'≈ 2900',method:'Moves only'});
  assert.deepEqual(headline({...d,state:'limited',method:'context',estimate:null}),{value:'Limited',method:'Peers'});
  assert.equal(headline({...d,state:'short',estimate:null}).value,'Too short');
  assert.equal(headline({estimate:null,method:null}).value,'Unavailable');
});
test('both reviewers see the identical synthetic high game across methods',()=>{
  const original=build=>['high','independentHigh'].map((name,i)=>({name,build,mode:i?'moves':'context',pgn:'case-'+build}));
  const a=matrix('sf19lite',{},original),b=matrix('nnue',{},original);
  assert.equal(a.length,4);
  for(const i of [0,1]){
    assert.equal(a[i].pgn,b[i+2].pgn);
    assert.equal(a[i+2].pgn,b[i].pgn);
    assert.equal(b[i+2].build,'nnue');
  }
});
