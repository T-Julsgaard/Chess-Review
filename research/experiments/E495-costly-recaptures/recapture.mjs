import assert from 'node:assert/strict';
import {expectedPoints,engineExpectedPoints} from '../../../lib/public-scoring.js';
import {uci} from '../E294-decisive-mistakes/legal.mjs';

export const costly=(x,y)=>x>=.10-1e-12&&y>=.10-1e-12;
const curve=s=>expectedPoints(s,{slopePerPawn:.5});
export function choice(previous,legal,best,played){
  assert(legal.includes(best)&&legal.includes(played));
  if(!previous?.captured||legal.length<2)return null;
  const takes=m=>m.to===previous.to&&!!m.captured;
  if(!legal.some(takes)||!legal.some(m=>!takes(m))||takes(best))return null;
  return takes(played);
}

export function recaptures(Chess,line,color,moves,packed,pairs){
  const b=new Chess(),c={n:0,errors:0,after:0,opportunities:0,takes:0,losses:0,joint:0};
  let previous=null;
  for(const [i,u] of line.entries()){
    const legal=b._moves(),played=legal.find(m=>uci(m)===u);
    assert(played);
    if(b.turn()===color&&legal.length>1){
      const t=moves[c.n++],p=pairs[i];
      assert(t.eligible&&t.ply===i+1&&t.legalChoices===legal.length);
      const best=legal.find(m=>uci(m)===packed[i][0][0]);
      assert(best&&p.at(-1).bestmove===u);
      const a=p[0].score,z=p.at(-1).score;
      assert.equal(engineExpectedPoints(a),t.bestExpected);
      assert.equal(engineExpectedPoints(z),t.played);
      const loss=costly(t.loss,curve(a)-curve(z));
      c.errors+=Number(loss);
      c.after+=Number(!!previous?.captured);
      const taken=choice(previous,legal,best,played);
      if(taken!==null){
        c.opportunities++;
        c.takes+=Number(taken);
        c.losses+=Number(loss);
        c.joint+=Number(taken&&loss);
      }
    }else assert.equal(packed[i],null);
    b._makeMove(played);
    previous=played;
  }
  assert.equal(c.n,moves.length);
  return c;
}
