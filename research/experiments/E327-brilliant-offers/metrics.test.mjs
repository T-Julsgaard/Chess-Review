import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quality,category,scan,aggregate} from './metrics.mjs';

test('quality separates soundness, large advantages and mate preservation',()=>{
  const cp=cp=>({cp}),mate=mate=>({mate});
  const q=(a,b=a)=>quality(a,b,2);
  assert(q(cp(-50)).strong);
  assert(!q(cp(-51)).strong);
  assert(q(cp(0),cp(-30)).near&&!q(cp(0),cp(-30)).strong);
  assert(!q(cp(0),cp(-70)).near);
  assert(!q(mate(-1)).strong);
  assert(!q(mate(2),mate(3)).strong);
  assert(q(mate(3),mate(2)).strong);
  assert(!q(cp(499)).decisive);
  assert(q(cp(500)).decisive);
  const c=(s,top,refund)=>category(q(s),top,s,s,{mateOnly:refund});
  assert.equal(c(cp(0),false,false),'ordinary');
  assert.equal(c(cp(0),true,true),'refund');
  assert.equal(c(cp(500),false,false),'otherWin');
  assert.equal(c(mate(2),true,true),'decisive');
  assert.equal(c(mate(3),true,true),'refund');
  assert.equal(c(mate(-1),true,false),'outside');
});

test('focal decision alignment, capture of an offered queen and weighted rates',()=>{
  const moves=['e2e4','e7e5','d1h5','b8c6','h5e5','c6e5'];
  const g={moves,decisionCounts:{w:3}};
  const packed=moves.map((m,i)=>i%2?null:[[m,0,null,0,1000,0]]);
  const run=scan(2);
  const {n,rows}=run(g,packed,4,'w');
  assert.equal(n.moves,3);
  assert.equal(n.taken,1);
  assert.equal(rows[0].index,4);
  assert.equal(rows[0].ply,5);
  assert.equal(rows[0].stationary,false);
  const win=run(g,moves.map((m,i)=>i%2?null:[[m,600,null,999,1,0]]),7,'w').n;
  assert.equal(win.decisiveTaken,1);
  assert.equal(win.taken,0);
  const other=run({...g,moves:moves.slice(0,5)},packed.slice(0,5),5,'w').n;
  assert.equal(other.unknown,1);
  const a=aggregate([{y:1520,band:'midHigh',weight:2,games:[n,other,n]},
    {y:750,band:'below',weight:0,games:[n,n,n]}]);
  assert.equal(a.general.people,1);
  assert.equal(a.general.weightedMoves,18);
  assert.equal(a.under2000.rate,1/3);
  assert.equal(a.supplement.games,3);
  assert.equal(a.below.people,0);
  assert.throws(()=>run({...g,decisionCounts:{w:2}},packed,6,'w'));
});
