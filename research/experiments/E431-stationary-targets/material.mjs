import assert from 'node:assert/strict';
import {uci} from '../E294-decisive-mistakes/legal.mjs';

const price={p:1,b:3,n:3,r:5,q:9};
const gain=m=>(price[m.captured]||0)+(m.promotion?price[m.promotion]-1:0);
function after(b,m,f){
  b._makeMove(m);
  try{return f();}finally{b._undoMove();}
}
const mate=(b,replies)=>replies.some(m=>after(b,m,()=>b.isCheckmate()));

export function exposure(b,move,strict){
  return after(b,move,()=>{
    const replies=b._moves(),targets=new Set();
    const displaced=new Set([move.to]);
    if(move.flags&96)displaced.add(move.to+(move.from<move.to?-1:1));
    for(const capture of replies){
      if(!(price[capture.captured]>=3))continue;
      if(strict&&displaced.has(capture.to))continue;
      const gross=gain(capture)-gain(move);
      if(gross<3)continue;
      const counts=after(b,capture,()=>{
        const answers=b._moves();
        if(answers.some(r=>r.captured&&r.to===capture.to&&(strict||gross-gain(r)<3)))return false;
        return !mate(b,answers);
      });
      if(counts)targets.add(capture.to);
    }
    return {targets,mating:(!strict||targets.size>0)&&mate(b,replies)};
  });
}

export function classify(b,played,best){
  const actual=exposure(b,played,true);
  if(!actual.targets.size||actual.mating)return null;
  const alternative=exposure(b,best,false);
  if(alternative.targets.size||alternative.mating)return null;
  const enemy=b.turn()==='w'?'b':'w';
  return [...actual.targets].some(s=>!b._attacked(enemy,s))?'newly':'attacked';
}

export function material(Chess,line,color,moves,packed){
  const b=new Chess();
  const result={n:0,costly:0,loss:0,newly:0,attacked:0};
  assert.equal(packed.length,line.length);
  for(const [i,u] of line.entries()){
    const legal=b._moves(),played=legal.find(m=>uci(m)===u);
    assert(played);
    if(b.turn()===color&&legal.length>1){
      const x=moves[result.n++];
      assert(x.eligible&&x.ply===i+1&&x.legalChoices===legal.length);
      assert(Number.isFinite(x.loss)&&x.loss>=0&&x.loss<=1);
      const best=legal.find(m=>uci(m)===packed[i][0][0]);
      assert(best);
      result.loss+=x.loss;
      if(!x.top&&x.loss>=.10-1e-12){
        assert.notEqual(best,played);
        result.costly++;
        const event=classify(b,played,best);
        if(event)result[event]++;
      }
    }else assert.equal(packed[i],null);
    b._makeMove(played);
  }
  assert.equal(result.n,moves.length);
  return result;
}
