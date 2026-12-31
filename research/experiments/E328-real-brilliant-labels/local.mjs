// Independent of the shortcut, recovery filter and engine. Both sides may
// stop the exchange only if a legal move outside the exchange exists.
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';

const values={p:1,b:3,n:3,r:5,q:9};
const credit=m=>(m.captured?values[m.captured]:0)+(m.promotion?values[m.promotion]-1:0);
const unknown=Symbol('unknown');

function exchange(chess,square,mover,balance,budget) {
  if(budget.used>=budget.limit) throw unknown;
  budget.used++;
  const legal=chess.moves({verbose:true});
  if(!legal.length) return balance;
  const maximize=chess.turn()===mover;
  const captures=legal.filter(m=>m.captured&&m.to===square);
  let score=captures.length===legal.length?(maximize?-Infinity:Infinity):balance;
  for(const capture of captures) {
    const value=exchange(new Chess(capture.after),square,mover,
      balance+(maximize?1:-1)*credit(capture),budget);
    score=maximize?Math.max(score,value):Math.min(score,value);
  }
  assert(Number.isInteger(score));
  return score;
}

export function follow(square,type,move) {
  if(move.from===square) return move.to;
  if(type==='r'&&(move.flags.includes('k')||move.flags.includes('q'))) {
    const rank=move.color==='w'?'1':'8',short=move.flags.includes('k');
    if(square===(short?'h':'a')+rank) return (short?'f':'d')+rank;
  }
  return square;
}

export function proveLocal(input,offer,boardExhausted,limit=20000) {
  const chess=new Chess(input.before),source=offer.square===input.to?input.from:offer.square;
  const budget={used:0,limit};
  assert(chess.isCheck()&&chess.turn()===input.color);
  assert.equal(chess.get(source)?.type,offer.type);
  assert.equal(chess.get(source)?.color,input.color);
  const legal=chess.moves({verbose:true});
  assert(legal.length>=2);
  const fail=reason=>({result:'unknown',reason,nodes:budget.used,choices:legal.length});
  if(boardExhausted) return fail('board-budget');
  let best=-Infinity,saves=0;
  try {
    for(const move of legal) {
      const after=new Chess(move.after),target=follow(source,offer.type,move);
      if(after.get(target)?.color!==input.color||after.get(target)?.type!==offer.type) throw unknown;
      const net=exchange(after,target,input.color,credit(move),budget);
      best=Math.max(best,net);
      if(net>=0) saves++;
    }
  } catch(error) {
    if(error!==unknown) throw error;
    return fail(budget.used>=limit?'oracle-budget':'piece-identity');
  }
  return {result:saves?'save':'unavoidable',nodes:budget.used,choices:legal.length,saves,best};
}
