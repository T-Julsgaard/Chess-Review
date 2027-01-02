import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {verifyFinish} from '../E467-mating-decision/link.mjs';
import {edit} from '../E467-mating-decision/mate.mjs';

const curve=s=>expectedPoints(s,{slopePerPawn:.5});
const points=s=>[engineExpectedPoints(s),curve(s)];
export function consequence(missed,offered,best,played){
  assert(missed||offered);
  const a=missed?[1,1]:points(best),b=offered?[0,0]:points(played);
  const large=a.every((v,i)=>v-b[i]>=.30-1e-12);
  return {large,missed:missed?large?'large':played.mate>0?'mate':
    b.every(v=>v>=.95)?'winning':'unclear':null,
    offered:offered?large?'large':a.every(v=>v<=.05)?'lost':'unclear':null,
    bestMateOne:best.mate===1,playedMatedOne:played.mate===-1,
    best:a,played:b};
}
function after(b,m,f){
  b._makeMove(m);
  try{return f();}finally{b._undoMove();}
}
const mate=(b,m)=>after(b,m,()=>b.isCheckmate());
const allows=(b,m)=>after(b,m,()=>b._moves().some(r=>mate(b,r)));
export function verify(b,moves,m,e,reply){
  assert(moves.length>1&&moves.includes(m));
  assert(e.missedMate||e.offeredMate);
  assert(!mate(b,m));
  assert.equal(e.missedMate,moves.some(r=>mate(b,r)));
  const offered=allows(b,m)&&moves.some(r=>!allows(b,r));
  assert.equal(e.offeredMate,offered);
  if(!offered)return null;
  if(!reply)return 'absent';
  return after(b,m,()=>{
    const r=b._moves().find(v=>uci(v)===reply);
    assert(r);
    return mate(b,r)?'mated':'escaped';
  });
}
export function replayGame(Chess,line,color,packed,stored){
  assert.equal(line.length,packed.length);
  const {events,...facts}=audit(Chess,line,color);
  if(stored)assert.deepEqual(facts,stored);
  const b=new Chess(),roots=[],incidents=[];
  let flag=0;
  for(const [ply,u] of line.entries()){
    const moves=b._moves(),m=moves.find(t=>uci(t)===u);
    assert(m);
    if(b.turn()===color&&moves.length>1){
      const e=events[roots.length];
      roots.push({ply,legal:moves.length});
      if(e.missedMate||e.offeredMate){
        const scores=packed[ply].map(decode);
        assert.equal(scores.at(-1).bestmove,u);
        assert.equal(scores.length,scores[0].bestmove===u?1:2);
        assert(moves.some(v=>uci(v)===scores[0].bestmove));
        const reply=verify(b,moves,m,e,line[ply+1]);
        if(reply==='mated')assert.equal(ply+2,line.length);
        const c=consequence(e.missedMate,e.offeredMate,scores[0].score,scores.at(-1).score);
        incidents.push({ply,decision:roots.length,reply,adverse:e.adverse,...c});
      }
      if(e.mate){
        assert.equal(ply,line.length-1);
        flag=verifyFinish(b,moves,m,e);
        continue;
      }
    }else assert.equal(packed[ply],null);
    b._makeMove(m);
  }
  assert.equal(roots.length,events.length);
  const end=b.isCheckmate()?b.turn()===color?'received':'delivered':'other';
  const corrected=edit({tactics:facts},flag).tactics;
  return {roots,flag,corrected,end,incidents};
}
