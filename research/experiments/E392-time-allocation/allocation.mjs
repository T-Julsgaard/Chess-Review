import assert from 'node:assert/strict';
import {timed} from '../E349-time-evidence/timing.mjs';
import {order} from '../E346-choice-habits/logit.mjs';
import {choices,names} from '../E346-choice-habits/choices.mjs';
import {expected} from '../E373-expected-choices/expected.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';

// Never pass a restricted score, played move, or realized loss into
// the clock alignment. E349 requires a numeric loss for its separate
// analysis, supplied here as a constant and never used.
export function durations(clock,n,color,control,roots,invalid=null){
  assert(roots.every(({ply,bestExpected},j)=>Number.isInteger(ply)&&ply>=1&&ply<=n&&
    ply%2===Number(color==='w')&&(!j||ply>roots[j-1].ply)&&Number.isFinite(bestExpected)&&
    bestExpected>=0&&bestExpected<=1));
  const tag=roots.map(({ply})=>({ply,eligible:true,loss:0}));
  const time=timed(clock,n,color,control,tag,invalid);
  if(time.reason)return {reason:time.reason};
  const seen=roots.filter(r=>r.ply>(color==='w'?1:2));
  assert.equal(seen.length,time.rows.length);
  const kept=[];
  for(const [j,{log,pressure,early}] of time.rows.entries()){
    const {ply,bestExpected}=seen[j];
    assert.equal(early,ply<=20);
    if(!pressure&&bestExpected>.05&&bestExpected<.95)kept.push({ply,log});
  }
  const pace=time.rows.reduce((s,x)=>s+x.log,0)/time.rows.length;
  if(![true,false].some(early=>kept.filter(d=>(d.ply<=20)===early).length>=2))
    return {reason:'insufficient roots'};
  return {pace,kept};
}

export function middle(weights,index){
  const half=order(index)&1;
  assert.equal(weights.length,2);
  const selected=weights[1-half];
  assert.equal(selected.length,3);
  assert.equal(selected[1].length,names.length);
  assert(selected[1].every(Number.isFinite));
  return selected[1];
}

// Only use the pre-choice legal options and unrestricted recommendation
// as E373 expected() arguments. The actual choice is checked separately.
export function recommendations(Chess,line,color,bests,weights,index,kept){
  const policy=middle(weights,index);
  const roots=choices(Chess,line,color),board=new Chess();
  const out=[];
  let seen=0;
  assert.equal(bests.length,line.length);
  for(const [j,move] of line.entries()){
    const moves=board._moves(),legal=moves.map(uci),played=legal.indexOf(move);
    assert(played>=0);
    if(board.turn()===color&&moves.length>1){
      const choice=roots[seen++];
      assert.equal(choice.ply,j);assert.equal(choice.played,played);
      assert(legal.includes(bests[j]));
      if(kept[out.length]?.ply===j+1){
        const p=expected(policy,choice.options,legal,bests[j]);
        out.push({ply:j+1,p,log:kept[out.length].log});
      }
    }else assert.equal(bests[j],null);
    board._makeMove(moves[played]);
  }
  assert.equal(out.length,kept.length);assert.equal(seen,roots.length);
  return out;
}

export function allocation(rows){
  assert(rows.every(({ply,p,log},i)=>Number.isInteger(ply)&&ply>=1&&(!i||ply>rows[i-1].ply)&&
    Number.isFinite(log)&&log>=0&&Number.isFinite(p)&&p>=0&&p<=1));
  const phases=[];
  let pairs=0,ties=0;
  for(const early of [true,false]){
    const a=rows.filter(r=>(r.ply<=20)===early),n=a.length;
    let valid=0,signal=0,rotation=0;
    for(let i=1;i<n;i++)for(let j=0;j<i;j++){
      const delta=a[j].p-a[i].p;
      if(Math.abs(delta)<=1e-12){ties++;continue;}
      const d=Math.sign(delta);
      signal+=d*Math.sign(a[i].log-a[j].log);
      rotation+=d*Math.sign(a[(i+n-1)%n].log-a[(j+n-1)%n].log);
      valid++;
    }
    if(valid)phases.push({signal:signal/valid,rotation:rotation/valid});
    pairs+=valid;
  }
  if(!pairs)return {reason:'no probability contrast'};
  const avg=k=>phases.reduce((s,x)=>s+x[k],0)/phases.length;
  return {signal:avg('signal'),rotation:avg('rotation'),pairs,ties,phases:phases.length};
}
