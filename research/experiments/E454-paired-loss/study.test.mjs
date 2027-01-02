import test from 'node:test';
import assert from 'node:assert/strict';
import {fit,quality,training,segments,knots} from './fit.mjs';
import {assess,pairedMate,improve,percentile} from './compare.mjs';
import {qualities} from '../E330-peer-quality/quality.mjs';

test('square deficit basis preserves original weighted RMS',()=>{
  const moves=[[.005,20],[0,2],[.6,100],[.3,25],[.8,50],[.7,30]];
  const q=qualities(moves.map(([bestExpected,quality])=>({eligible:true,bestExpected,quality})));
  assert(Math.abs(quality(segments(moves))-q.rms)<1e-10);
  assert.throws(()=>segments([[0,15]]));
  assert.equal(quality(segments([[.5,100]])),100);
});
test('positive slopes throughout all knot boundaries and a dense grid',()=>{
  const model=fit([[.4,-.9,.2,-.8,0,.7]]);
  assert(model.final<model.initial&&model.residual<1e-7);
  assert(model.b.every(x=>x>0));
  let last=-1;
  for(let i=0;i<=1000;i++){
    const q=quality(segments([[.3,i/10],[.4,50]]),model.b);
    assert(q>last);last=q;
  }
  for(const u of knots){
    const q=100*(1-Math.sqrt(u));
    assert(Math.abs(quality(segments([[.2,q]]))-q)<1e-10);
  }
});
test('symmetric examples fall back to a symmetric fit',()=>{
  const x=[.5,0,.2,0,0,0],y=x.map(v=>-v);
  const a=fit([x,y]),b=fit([y,x]);
  assert(a.b.every((v,i)=>Math.abs(v-b.b[i])<1e-8));
  assert.throws(()=>fit([]));
});
test('exclude player fold, targeted extras and calibration',()=>{
  const pair=[{tactics:{rate:0},segments:[.2]},{tactics:{rate:.1},segments:[.6]}];
  const rows=['cal','supplement','general','general'].map((sample,pool)=>({pool,sample,pair}));
  assert.deepEqual(training(rows,2),[[.6-.2]]);
  assert.equal(training(rows,5).length,2);
});
test('midpoint percentiles handle ties and both extremes',()=>{
  const a=[10,20,20,30];
  assert.deepEqual([2,10,20,22,32].map(x=>percentile(a,x)),[0,13,50,75,100]);
  assert.throws(()=>percentile([],10));
});
test('top-move substitution ignores zero opportunity',()=>{
  const b=fit([[1,0,0,0,0,0]]).b;
  assert.equal(improve({quality:[[0,1],[.3,100]]},b),null);
  assert.equal(improve({quality:[[0,1],[.3,60]]},b),100);
});
test('mate contrasts require distinct games and a clean mate',()=>{
  const yes={tactics:{mate:1}},no={tactics:{missed:1,mate:1}},none={tactics:{}};
  assert.deepEqual(pairedMate([no,none,yes]),[yes,no]);
  assert.equal(pairedMate([no,none,none]),null);
});
test('no advancement without both beginner and intermediate contrasts',()=>{
  const out=assess([]);
  assert(!out.screen.peers.general.positive&&!out.screen.percentile.cal.middle);
});
