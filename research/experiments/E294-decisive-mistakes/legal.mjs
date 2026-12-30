import assert from 'node:assert/strict';
const square=i=>'abcdefgh'[i%16]+(8-(i>>4));
export const uci=m=>square(m.from)+square(m.to)+(m.promotion||'');
export function indices(Chess,g){
  const b=new Chess(),out={w:[],b:[]};
  for(const [ply,u] of g.moves.entries()){
    const moves=b._moves(),m=moves.find(x=>uci(x)===u);
    assert(m,'Invalid move');
    if(moves.length>1)out[b.turn()].push({ply,legal:moves.length});
    b._makeMove(m);
  }
  for(const c of ['w','b'])assert.equal(out[c].length,g.decisionCounts[c]);
  return out;
}
