import assert from 'node:assert/strict';
import {expectedPoints,engineExpectedPoints} from '../../../lib/public-scoring.js';
import {uci} from '../E294-decisive-mistakes/legal.mjs';

import {exposure} from '../E431-stationary-targets/material.mjs';

export const costly=(x,y)=>x>=.10-1e-12&&y>=.10-1e-12;
const curve=s=>expectedPoints(s,{slopePerPawn:.5});
export function choice(b,legal,best,played){
  if(legal.length<2||!b.isCheck())return null;
  assert(legal.includes(best)&&legal.includes(played));
  const danger=m=>{
    const {targets,mating}=exposure(b,m,false);
    return mating||targets.size>0;
  };
  if(danger(best))return null;
  let bad=0,unsafe=false;
  for(const m of legal)if(m!==best&&danger(m)){
    bad++;
    if(m===played)unsafe=true;
  }
  return bad?{unsafe,fraction:bad/legal.length}:null;
}

export function evasions(Chess,line,color,moves,packed,pairs){
  const b=new Chess(),c={n:0,errors:0,checks:0,opportunities:0,exposed:0,costly:0,danger:0};
  assert.equal(packed.length,line.length);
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
      assert.equal(t.inCheck,Number(b.isCheck()));
      c.checks+=t.inCheck;
      const event=choice(b,legal,best,played);
      if(event){
        c.opportunities++;
        c.danger+=event.fraction;
        c.exposed+=Number(event.unsafe);
        c.costly+=Number(event.unsafe&&loss);
      }
    }else assert.equal(packed[i],null);
    b._makeMove(played);
  }
  assert.equal(c.n,moves.length);
  return c;
}
