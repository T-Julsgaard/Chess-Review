import assert from 'node:assert/strict';
import {movesOnlyRating} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {inputs,predict} from '../E283-performance-review/candidate.mjs';
import {apply} from '../E284-high-ratings/candidate.mjs';
import {board} from '../E290-beginner-peers/board.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {decisions} from '../E311-sf19-peers/model.mjs';

export function sequence(moves){
  const losses=moves.map(m=>m.loss).sort((a,b)=>b-a);
  const x={second:losses[1],third:losses[2]};
  let streak=0,previous=-10,count=0,repeat=0,recovered=0,after=0;
  let longest=0,steady=0,eligible=0;
  for(const [i,m] of moves.entries()){
    if(i>0&&moves[i-1].loss>=.15){
      recovered+=Number(m.bestExpected>=.25);
      after+=m.loss;
    }
    if(m.bestExpected<.1||m.bestExpected>.9){streak=0;continue}
    eligible++;
    if(m.loss>=.15){repeat+=Number(i-previous<=3);previous=i;count++}
    streak=m.cpLoss<=30?streak+1:0;
    longest=Math.max(longest,streak);
    steady+=Number(streak>=3);
  }
  return {...x,eligibleCount:Math.log1p(eligible),steady:steady/(eligible+5),
    repeatErrors:repeat/(eligible+5),errorRate:(count+1)/(eligible+8),
    longest:Math.log1p(longest),recoveries:recovered/moves.length,after:after/moves.length};
}
const cp=s=>s.mate!=null?Math.sign(s.mate)*1500:Math.min(1500,Math.max(-1500,s.cp));
// Reconstruct E282 on a single side. Other roots may be absent.
export function observations(Chess,line,packed,color,quality){
  const b=new Chess(),roots=[];
  assert.equal(packed.length,line.length);
  for(const [ply,u] of line.entries()){
    const legal=b._moves(),m=legal.find(v=>uci(v)===u);
    assert(m);
    if(b.turn()===color&&legal.length>1){
      assert(packed[ply]&&legal.some(v=>uci(v)===packed[ply][0][0]));
      roots.push({ply,legal:legal.length,material:b.board().flat().filter(Boolean).length,inCheck:Number(b.isCheck())});
    }
    b._makeMove(m);
  }
  const moves=decisions(packed,roots,line,quality);
  const pairs=Array(line.length).fill(null);
  for(const [i,{ply,material,inCheck}] of roots.entries()){
    const pair=pairs[ply]=packed[ply].map(decode);
    const best=pair[0].score,actual=pair.at(-1).score;
    Object.assign(moves[i],{material,inCheck,seconds:null,remaining:null,
      cpLoss:Math.max(0,cp(best)-cp(actual)),balanced:Number(Math.abs(cp(best))<=100),
      draw:best.mate!=null?0:best.wdl[1]/1000});
  }
  return {moves,pairs};
}
export function game(Chess,line,timeControl,packed,models,colors){
  const styles=board(Chess,line,timeControl,null);
  return colors.map(color=>{
    const {moves,pairs}=observations(Chess,line,packed,color,models.cal.quality);
    assert(moves.length>=10);
    const input=inputs(moves,pairs,timeControl,null),style=styles[color];
    assert(!input.complete&&!style.complete);
    const base=apply(models.e4,style,predict(models.e3.sf19,input)).candidate;
    const shipped=movesOnlyRating(moves,models.cal.movesOnly.sf19.model);
    const rich={base,shipped,...sequence(moves),...Object.fromEntries(
      Object.entries(style.rich).map(([k,v])=>['board_'+k,v])),...input.rich};
    assert(Object.values(rich).every(Number.isFinite));
    return {moves,rich};
  });
}
export function guardOffset(residuals){
  const k=Math.ceil(.95*(residuals.length+1));
  assert(k<=residuals.length&&residuals.every(Number.isFinite));
  return Math.max(0,residuals.slice().sort((a,b)=>a-b)[k-1]);
}
export function fit(rows,held){
  const tree=fitMoves(rows,{kind:'boost',rounds:240,depth:4,clock:false});
  const offset=guardOffset(held.map(r=>r.ratingTarget-estimate(tree,r)));
  return {tree,offset};
}
export function forecast(model,rich){
  const direct=estimate(model.tree,{rich});
  const {base,shipped}=rich;
  const guard=Math.min(shipped,direct+model.offset);
  return {base,shipped,direct,guard};
}
