import assert from 'node:assert/strict';
import {uci} from '../E294-decisive-mistakes/legal.mjs';

export const move=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
const name=m=>m.from+m.to+(m.promotion||'');
const claim=b=>b.isDrawByFiftyMoves()||b.isThreefoldRepetition()||b.isInsufficientMaterial();
const stop=Symbol('move budget exhausted');

// Private generator for search. Track repetitions explicitly for every
// nonterminal branch, including a defender's intended drawing reply.
function visit(b,m,fn,leaf=false){
  b._makeMove(m);
  const position=leaf?null:b.fen();
  if(position)b._incPositionCount(position);
  try{return fn();}finally{
    if(position)b._decPositionCount(position);
    b._undoMove();
  }
}
function spend(budget){
  if(budget.count>=budget.max)throw stop;
  budget.count++;
}
function attack(b,depth,budget){
  if(claim(b))return null;
  const moves=b._moves();
  for(const m of moves){
    spend(budget);
    const tree=visit(b,m,()=>{
      if(b.isCheckmate())return {win:uci(m)};
      if(depth===1)return null;
      const replies=defend(b,depth-1,budget);
      return replies?{win:uci(m),replies}:null;
    },depth===1);
    if(tree)return tree;
  }
  return null;
}
function defend(b,depth,budget){
  if(claim(b))return null;
  const replies=[],moves=b._moves();
  if(!moves.length)return null;
  for(const m of moves){
    spend(budget);
    const answer=visit(b,m,()=>attack(b,depth,budget));
    if(!answer)return null;
    replies.push({reply:uci(m),answer});
  }
  return replies;
}

export function search(b,max=50000){
  const budget={max,count:0};
  const fen=b.fen();
  let complete=0;
  try{
    for(const depth of [1,2]){
      const proof=defend(b,depth,budget);
      if(proof)return {depth,proof,nodes:budget.count,complete:depth,stopped:false};
      complete=depth;
    }
  }catch(e){if(e!==stop)throw e;}
  finally{assert.equal(b.fen(),fen);}
  return {depth:0,proof:null,nodes:budget.count,complete,stopped:complete<2};
}

// Re-evaluate the strategy with public legal moves, without referring to
// cached engine evaluations, search moves, or the game's actual suffix.
function play(b,u,fn){
  const m=b.move(move(u));
  assert.equal(name(m),u);
  try{return fn();}finally{assert.equal(name(b.undo()),u);}
}
export function verify(b,proof,depth){
  assert(Number.isInteger(depth)&&depth>=1&&depth<=2);
  assert(!b.isGameOver());
  const legal=b.moves({verbose:true}).map(name);
  assert(Array.isArray(proof)&&proof.length>0);
  assert.deepEqual(proof.map(r=>r.reply).sort(),legal.sort());
  for(const {reply,answer} of proof)play(b,reply,()=>{
    assert(!b.isGameOver());
    play(b,answer.win,()=>{
      if(answer.replies){
        assert(depth>1);
        verify(b,answer.replies,depth-1);
      }else assert(b.isCheckmate());
    });
  });
}
export function prove(b,played){
  assert(!b.isCheckmate());
  const wins=b.moves({verbose:true}).filter(m=>m.san.endsWith('#')).map(name);
  assert(wins.length>0&&!wins.includes(played));
  const alternative=wins[0];
  play(b,alternative,()=>assert(b.isCheckmate()));
  const fen=b.fen(),rep=b.isThreefoldRepetition();
  const result=play(b,played,()=>{
    assert(!b.isCheckmate());
    const r=search(b);
    if(r.proof)verify(b,r.proof,r.depth);
    return r;
  });
  assert.equal(b.fen(),fen);assert.equal(b.isThreefoldRepetition(),rep);
  return {alternative,...result};
}
