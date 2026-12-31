import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {mask,skip,key,searchGame} from './sparse.mjs';
import {pack,unpack} from '../E282-rating-models/evidence.mjs';

test('skip opponents, retain exact prefixes and enforce checkpoint identity',async()=>{
  const g={moves:['e2e4','e7e5','g1f3','b8c6'],decisionCounts:{w:2,b:2}};
  const selected=mask(Chess,g,'b'),cache=new Map(),signature={game:'demo'};
  assert.deepEqual([...selected],[1,3]);
  for(const ply of selected){
    const history=g.moves.slice(0,ply);
    cache.set(key(history,null),{bestmove:ply===1?'c7c5':'b8c6'});
    if(ply===1)cache.set(key(history,'e7e5'),{bestmove:'e7e5'});
  }
  const task=stop=>searchGame(null,g,{},cache,new Set(),signature,()=>stop,selected);
  assert.equal(await task(true),null);
  const bytes=pack(await task(false)),p=unpack(bytes,signature);
  assert.deepEqual(p.rows.map(r=>r?.length??null),[null,2,null,1]);
  assert.equal(p.hits,3);assert.equal(p.calls,0);
  assert.throws(()=>unpack(bytes,{game:'other'}));
  const b=new Chess();
  assert.throws(()=>skip(b,[],'e2e4'));
  skip(b,null,'e2e4');assert.equal(b.turn(),'b');
});
