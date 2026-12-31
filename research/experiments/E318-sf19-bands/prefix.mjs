import assert from 'node:assert/strict';
import {digest} from '../E282-rating-models/evidence.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {key} from '../E314-fresh-800/sparse.mjs';

// E282's worker-time projection assumes twelve workers. Allow room for
// the independent history and browser checks on this machine.
export const limit=9;
export function project({hours,bytes}){
  const adjusted=hours*12/limit;
  return {hours:adjusted,bytes,pass:adjusted<=3&&bytes<=256*2**20};
}
export function addSparse(pool,wanted,source,entries){
  assert.equal(entries.length,source.length);
  for(const [i,[id,rows]] of entries.entries()){
    const g=source[i],history=[];
    assert.equal(digest(g),id);
    assert.equal(rows.length,g.moves.length);
    for(const [j,pair] of rows.entries()){
      const u=g.moves[j];
      if(pair!==null){
        assert.equal(pair.at(-1)[0],u);
        assert.equal(pair.length,pair[0][0]===u?1:2);
        for(const [p,row] of pair.entries()){
          const k=key(history,p?u:null);
          if(wanted.has(k))pool.set(k,decode(row));
        }
      }
      // Preserve the skipped opponent and forced moves in the prefix.
      history.push(u);
    }
  }
}
