import assert from 'node:assert/strict';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
function after(board,move,check){
  board._makeMove(move);
  try{return check()}finally{board._undoMove()}
}
const mates=(b,m)=>after(b,m,()=>b.isCheckmate());

// Tactical certificates are about legal continuations on the board.
// No use of the actual opponent response, future engine data or result.
export function classify(b,m){
  assert(b._moves().some(x=>mates(b,x))&&!mates(b,m),'Expected missed mate');
  return after(b,m,()=>{
    const replies=b._moves();
    if(!replies.length){assert(b.isStalemate());return 'stalemate'}
    if(replies.some(x=>mates(b,x)))return 'countermate';
    if(replies.every(x=>after(b,x,()=>b._moves().some(y=>mates(b,y)))))return 'forced';
    return 'other';
  });
}

export function certificates(Chess,g,roots,events){
  assert.equal(roots.length,events.length);
  const map=new Map();
  events.forEach((v,i)=>{if(v.missedMate)map.set(roots[i].ply,i)});
  const found=[];
  if(!map.size)return found;
  const b=new Chess();
  for(const [ply,u] of g.moves.entries()){
    const m=b._moves().find(x=>uci(x)===u);
    assert(m);
    if(map.has(ply))found.push({index:map.get(ply),fact:classify(b,m)});
    b._makeMove(m);
  }
  assert.equal(found.length,map.size);
  return found;
}
export function category(fact,a,b){
  assert([a,b].every(v=>v>=0&&v<=1));
  if(fact!=='other')return fact;
  return Math.min(a,b)>=.9?'winning':Math.max(a,b)<=.5?'lostChance':'uncertain';
}
// For multiple misses, prefer a demonstrable tactical consequence
// over model inference, then an unresolved case over a retained win.
export const severity=['countermate','stalemate','lostChance','uncertain','winning','forced'];
export function worst(misses){
  return severity.find(k=>misses.includes(k))??'none';
}
