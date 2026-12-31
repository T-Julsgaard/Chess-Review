import {test} from 'node:test';
import assert from 'node:assert/strict';
import {digest} from '../E282-rating-models/evidence.mjs';
import {key} from '../E314-fresh-800/sparse.mjs';
import {addSparse,project} from './prefix.mjs';
const g={moves:['e2e4','e7e5','g1f3']};
const rows=[null,null,[['d2d4',15,null,30,950,20],['g1f3',8,null,20,970,10]]];
const top=key(g.moves.slice(0,2),null),played=key(g.moves.slice(0,2),'g1f3');
test('synthetic sparse cache keeps skipped plies and the search restriction',()=>{
  const pool=new Map();
  addSparse(pool,new Set([top,played]),[g],[[digest(g),rows]]);
  assert.equal(pool.get(top).bestmove,'d2d4');assert.equal(pool.get(played).bestmove,'g1f3');
  assert.equal(pool.size,2);
  assert.throws(()=>addSparse(pool,new Set([played]),[g],[['wrong',rows]]));
  const other={moves:['e2e4','e7e5','d2d4']};
  assert.throws(()=>addSparse(pool,new Set(),[other],[[digest(other),rows]]));
});
test('pilot projection accounts for the twelve-worker budget',()=>{
  assert.equal(project({hours:1.5,bytes:1024}).hours,1.5);
  assert.equal(project({hours:3.5,bytes:1024}).pass,false);
});
