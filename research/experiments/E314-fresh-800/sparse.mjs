import assert from 'node:assert/strict';
import {indices,uci} from '../E294-decisive-mistakes/legal.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';

export const mask=(Chess,g,color)=>new Set(indices(Chess,g)[color].map(x=>x.ply));
export function skip(board,rows,played){
  assert.equal(rows,null);
  const move=board._moves().find(m=>uci(m)===played);
  assert(move);
  board._makeMove(move);
}
export const key=(a,r)=>a.join(' ')+'|'+(r||'');
// Same search and cache protocol as E282. Only omit unscored roots.
export async function searchGame(engine,g,p,cache,shared,signature,stopping,selected){
  const start=performance.now(),rows=[];
  let calls=0,hits=0;
  for(let i=0;i<g.moves.length;i++){
    if(stopping())return null;
    if(!selected.has(i)){rows.push(null);continue}
    const history=g.moves.slice(0,i),played=g.moves[i];
    async function lookup(restricted){
      const k=key(history,restricted);
      if(cache.has(k)){hits++;return cache.get(k)}
      const pending=engine.search(history,restricted,p.config.budget).then(result=>{
        calls+=result.exactRecovery?2:1;
        const row={...result,restricted};
        validateSearch(row);
        return row;
      });
      if(shared.has(history.join(' ')))cache.set(k,pending);
      return pending;
    }
    const best=await lookup(null);
    rows.push(played===best.bestmove?[best]:[best,await lookup(played)]);
  }
  return {signature,rows,calls,hits,workerMs:Math.round(performance.now()-start)};
}
