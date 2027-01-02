import assert from 'node:assert/strict';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {move} from '../E474-alternative-mates/proof.mjs';

export const schedule=[
  {depth:5,checks:true,max:150000},
  {depth:3,checks:false,max:250000},
  {depth:4,checks:false,max:400000},
  {depth:5,checks:false,max:600000}
];
const stop=Symbol('trial limit');
const draw=b=>b.isDrawByFiftyMoves()||b.isInsufficientMaterial()||b.isThreefoldRepetition();
function visit(b,m,fn){
  b._makeMove(m);
  const position=b.fen();
  b._incPositionCount(position);
  try{return fn();}finally{b._decPositionCount(position);b._undoMove();}
}

export function attempt(b,{depth,checks,max}){
  assert(Number.isInteger(depth)&&depth>0&&depth<=5&&Number.isInteger(max)&&max>0);
  let trials=0;
  function spend(){
    if(trials>=max)throw stop;
    trials++;
  }
  function defend(left,replies){
    if(!replies.length||draw(b))return null;
    const tree=[];
    for(const reply of replies){
      spend();
      const answer=visit(b,reply,()=>attack(left));
      if(!answer)return null;
      tree.push({reply:uci(reply),answer});
    }
    return tree;
  }
  function attack(left){
    if(draw(b))return null;
    const candidates=[];
    for(const m of b._moves()){
      spend();
      b._makeMove(m);
      try{
        const check=b.isCheck();
        if(!check&&(left===1||checks))continue;
        const replies=b._moves();
        if(!replies.length){
          if(check)return {win:uci(m)};
          continue;
        }
        if(left>1)candidates.push({check,m,replies});
      }finally{b._undoMove();}
    }
    candidates.sort((a,b)=>Number(b.check)-Number(a.check)||a.replies.length-b.replies.length);
    for(const {m,replies} of candidates){
      const tree=visit(b,m,()=>defend(left-1,replies));
      if(tree)return {win:uci(m),replies:tree};
    }
    return null;
  }
  const start=b.fen(),counts={...b._positionCount};
  try{
    const proof=defend(depth,b._moves());
    return {depth,checks,proof,trials,stopped:false};
  }catch(e){
    if(e!==stop)throw e;
    return {depth,checks,proof:null,trials,stopped:true};
  }finally{assert.equal(b.fen(),start);assert.deepEqual({...b._positionCount},counts);}
}

export function solve(b,prior){
  const passes=[];
  let complete=prior;
  for(const settings of schedule){
    const {proof,...info}=attempt(b,settings);
    passes.push(info);
    if(proof)return {proof,passes,complete};
    if(!info.checks&&!info.stopped)complete=info.depth;
  }
  return {proof:null,passes,complete};
}

const name=m=>m.from+m.to+(m.promotion||'');
function play(b,u,run){
  assert.equal(name(b.move(move(u))),u);
  try{return run();}finally{assert.equal(name(b.undo()),u);}
}

// Only the public move API is used for certificate replay.
export function verify(b,proof,depth,checks=false){
  assert(Number.isInteger(depth)&&depth>=1&&depth<=5&&!b.isGameOver());
  assert(Array.isArray(proof)&&proof.length);
  const legal=b.moves({verbose:true}).map(name);
  assert.deepEqual(proof.map(r=>r.reply).sort(),legal.sort());
  let longest=0,branches=0;
  for(const {reply,answer} of proof)play(b,reply,()=>{
    assert(!b.isGameOver());
    play(b,answer.win,()=>{
      branches++;
      if(checks)assert(b.isCheck());
      if(answer.replies){
        assert(depth>1);
        const child=verify(b,answer.replies,depth-1,checks);
        longest=Math.max(longest,1+child.longest);
        branches+=child.branches;
      }else{
        assert(b.isCheckmate());
        longest=Math.max(longest,1);
      }
    });
  });
  return {longest,branches};
}

export function position(Chess,prefix){
  const b=new Chess();
  for(const u of prefix.slice(0,-1))assert.equal(name(b.move(move(u))),u);
  const played=prefix.at(-1),legal=b.moves({verbose:true});
  assert(legal.some(m=>m.san.endsWith('#')&&name(m)!==played));
  assert.equal(name(b.move(move(played))),played);
  assert(!b.isCheckmate());
  return b;
}

export function checkResult(b,r,prior){
  assert(r.passes.length&&r.passes.length<=schedule.length);
  if(!r.proof)assert.equal(r.passes.length,schedule.length);
  let complete=prior;
  for(const [i,p] of r.passes.entries()){
    const s=schedule[i];
    assert.equal(p.depth,s.depth);assert.equal(p.checks,s.checks);
    assert(Number.isInteger(p.trials)&&p.trials>=0&&p.trials<=s.max);
    if(p.stopped)assert.equal(p.trials,s.max);
    else if(!p.checks&&(!r.proof||i!==r.passes.length-1))complete=p.depth;
  }
  assert.equal(r.complete,complete);
  if(!r.proof)return {longest:0,branches:0};
  const pass=r.passes.at(-1);
  assert(!pass.stopped);
  const result=verify(b,r.proof,pass.depth,pass.checks);
  assert(result.longest>prior);
  return result;
}
