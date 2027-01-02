import assert from 'node:assert/strict';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {exposure} from '../E431-stationary-targets/material.mjs';

export function cleanCapture(b){
  for(const m of b._moves()){
    if(!['n','b','r','q'].includes(m.captured))continue;
    b._makeMove(m);
    try{
      const replies=b._moves();
      if(replies.some(r=>r.to===m.to&&r.captured))continue;
      const mate=replies.some(r=>{
        b._makeMove(r);
        try{return b.isCheckmate();}finally{b._undoMove();}
      });
      if(!mate)return true;
    }finally{b._undoMove();}
  }
  return false;
}

export function threat(b){
  if(b.isCheck())return false;
  const side=b._turn,ep=b._epSquare;
  assert.equal(b.turn(),side);
  try{
    b._turn=side==='w'?'b':'w';
    b._epSquare=-1;
    return cleanCapture(b);
  }finally{
    b._turn=side;
    b._epSquare=ep;
  }
}

function safe(b,m){
  const v=exposure(b,m,false);
  return !v.mating&&!v.targets.size;
}

export function defense(Chess,line,color,moves,packed){
  const b=new Chess();
  const counts={tested:0,threats:0,afterCapture:0,opportunities:0,material:0,low:0,effective:0};
  let previous=null,n=0;
  for(const [j,u] of line.entries()){
    const legal=b._moves(),played=legal.find(m=>uci(m)===u);
    assert(played);
    if(b.turn()===color&&legal.length>1){
      const x=moves[n++];
      assert(x.eligible&&x.ply===j+1&&x.legalChoices===legal.length);
      assert(Number.isFinite(x.loss)&&x.loss>=0&&x.loss<=1);
      const best=legal.find(m=>uci(m)===packed[j][0][0]);
      assert(best);
      if(!b.isCheck()){
        counts.tested++;
        if(threat(b)){
          counts.threats++;
          counts.afterCapture+=Number(!!previous?.captured);
          if(safe(b,best)){
            counts.opportunities++;
            const material=played===best||safe(b,played),low=x.loss<.1-1e-12;
            counts.material+=Number(material);
            counts.low+=Number(low);
            counts.effective+=Number(material&&low);
          }
        }
      }
    }
    b._makeMove(played);
    previous=played;
  }
  assert.equal(n,moves.length);
  return counts;
}
