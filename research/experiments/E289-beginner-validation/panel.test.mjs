import {test} from 'node:test';
import assert from 'node:assert/strict';
import {band,compatible,outcome} from './panel.mjs';
const a={id:'a',sourceMonth:'2026-07',timeControl:'180+2',result:'1-0',
  players:[{id:'p',color:'w',rating:720},{id:'r',color:'b',rating:750}]};
const b={...a,id:'b',result:'0-1',players:[{id:'x',color:'w',rating:800},{id:'p',color:'b',rating:770}]};
test('match the same result from the focal perspective regardless of color',()=>{
  assert(compatible(a,b,'p'));
  assert(!compatible(a,{...b,result:'1-0'},'p'));
  const draw='1/2-1/2';
  assert(!compatible(a,{...b,result:draw},'p'));
  assert(compatible({...a,result:draw},{...b,result:draw},'p'));
  assert.equal(outcome({...b,result:draw},b.players[1]),.5);
});
test('reject repeated opponents, different clock rules, large gaps and band changes',()=>{
  assert(!compatible(a,{...b,timeControl:'60+0'},'p'));
  assert(!compatible(a,{...b,players:[a.players[1],b.players[1]]},'p'));
  assert(!compatible(a,{...b,players:[b.players[0],{...b.players[1],rating:771}]},'p'));
  assert.equal(band(799),'below800');assert.equal(band(800),'lower');
});
