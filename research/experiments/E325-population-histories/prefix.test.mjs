import test from 'node:test';
import assert from 'node:assert/strict';
import {project,pilotIndices,requested} from './prefix.mjs';
import {key} from '../E314-fresh-800/sparse.mjs';

test('binary membership equals explicit prefix keys with restrictions and promotion suffixes',()=>{
  const games=['e2e4 e7e5','e2e4','e2e4','e2e4 c7c5','c2c4 c7c5','a7a8q g8f6','d2d4 d7d5']
    .map(s=>({moves:s.split(' ')}));
  const seen=new Set(),mask=requested(games);
  for(const g of games)for(const [i,m] of g.moves.entries()){
    for(const played of [null,m])seen.add(key(g.moves.slice(0,i),played));
  }
  for(const g of games)for(let i=0;i<=g.moves.length;i++){
    for(const played of [null,'a7a8q','a7a8','a7a8n','b1a3',...games.flatMap(g=>g.moves)]){
      const k=key(g.moves.slice(0,i),played);
      assert.equal(mask.has(k),seen.has(k),k);
    }
  }
  assert(!mask.has(key(['a7a8'],null)));
  assert(!mask.has(key(['c7c5','c2c4'],null)));
  mask.clear();assert(!mask.has(key([],null)));
});
test('pilot spans the queue and enforces both caps',()=>{
  const a=pilotIndices(50000);
  assert.equal(a.size,36);
  assert(Math.min(...a)<700&&Math.max(...a)>49000);
  assert.equal(project({hours:6,bytes:512*2**20}).pass,true);
  assert.equal(project({hours:6.01,bytes:1}).pass,false);
  assert.equal(project({hours:1,bytes:513*2**20}).pass,false);
});
