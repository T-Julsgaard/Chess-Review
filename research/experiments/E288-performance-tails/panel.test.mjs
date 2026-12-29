import {test} from 'node:test';
import assert from 'node:assert/strict';
import {band,compatible,won} from './panel.mjs';

const game=(id,other,rating,color,result)=>({id,timeControl:'180+2',sourceMonth:'2026-07',result,
  players:[{id:'p',color,rating},{id:other,color:color==='w'?'b':'w',rating:900}]});
test('match one win and loss, allowing a change of color and 50 rating points',()=>{
  const a=game('a','x',850,'w','1-0'),b=game('b','y',900,'b','1-0');
  assert(won(a,a.players[0]));assert(!won(b,b.players[0]));assert(compatible(a,b,'p'));
  for(const other of [{...b,result:'0-1'},{...b,timeControl:'180+0'},{...b,sourceMonth:'2026-06'},
    {...b,id:'a'},game('b','x',900,'b','1-0'),game('b','y',901,'b','1-0')]){
    assert(!compatible(a,other,'p'));
  }
  assert(!compatible(game('a','x',799,'w','1-0'),game('b','y',800,'b','1-0'),'p'));
});
test('strata include both boundaries of the priority bands',()=>{
  assert.deepEqual([799,800,999,1000,1799,1800,2199,2200,2499].map(band),
    ['below800','lower','lower','middle','middle','strong','strong','upper','upper']);
});
