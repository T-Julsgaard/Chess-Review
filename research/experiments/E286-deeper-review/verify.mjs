import assert from 'node:assert/strict';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {encode} from '../E282-rating-models/compact.mjs';

export function verify(Chess,query,result,id,n,i){
  assert.deepEqual(result.signature,{id,n,i,key:digest(query)});
  const b=new Chess();
  for(const u of query.history)b.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
  const legal=b.moves({verbose:true}).map(m=>m.lan);
  const [best,...replies]=result.rows;
  assert.equal(best.restricted,null);
  assert(legal.length>=2&&legal.includes(best.bestmove));
  assert.deepEqual(replies.map(r=>r.restricted),query.played.filter(u=>u!==best.bestmove));
  for(const row of result.rows){
    validateSearch(row);encode(row);assert(legal.includes(row.bestmove));
  }
  assert.equal(result.calls,result.rows.reduce((s,r)=>s+(r.exactRecovery?2:1),0));
}
