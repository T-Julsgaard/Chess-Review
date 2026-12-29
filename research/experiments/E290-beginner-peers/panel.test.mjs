import {test} from 'node:test';
import assert from 'node:assert/strict';
import {partition} from './panel.mjs';
test('reference is disjoint from the new board fit, retaining source order and quotas',()=>{
  const games=Array.from({length:400},(_,i)=>({id:i,selection:i%2?'lower':'below800',
    players:[{rating:i%2?800:799},{rating:860}]}));
  const {fit,reference}=partition(games);
  assert.equal(fit.length,100);assert.equal(reference.length,300);
  assert.equal(reference.filter(g=>g.selection==='lower').length,120);
  assert.equal(reference.at(-1).id,358);assert.equal(fit[0].id,241);
  assert.equal(new Set([...fit,...reference]).size,400);
  assert.throws(()=>partition(games.slice(0,350)));
});
