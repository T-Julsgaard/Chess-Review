import assert from 'node:assert/strict';
import test from 'node:test';
import {describe} from './summary.mjs';
function example(n=12){
  const ratingMoves=Array.from({length:n},()=>({eligible:true,top:true,engine:'sf19',bestExpected:.5,loss:0}));
  return {side:{complete:true,ratingMethod:'context',rating:1609,decisions:n,ratingMoves},
    build:'sf19lite',primaryTop:4,recorded:1500,requested:'context',peerSupported:true,depth:8};
}
test('a late stretch suppresses only the peer number and never lowers strength',()=>{
  const x=example(),a=x.side.ratingMoves;
  a[2]={...a[2],top:false,loss:.5};
  for(let i=3;i<12;i++)a[i].bestExpected=0;
  const before=structuredClone(x);
  assert.equal(describe(x).tail,9);
  assert.equal(describe(x).estimate,null);
  assert.deepEqual(x,before);
  x.side.ratingMethod='moves';
  assert.equal(describe(x).estimate,1600);
  assert.equal(describe(x).account,1500);
  x.side.ratingMethod='context';a[6].bestExpected=.4;
  assert.equal(describe(x).tail,0);
  assert.equal(describe(x).estimate,1600);
});
test('support, missing ratings and invalid evidence fail safely',()=>{
  const x=example();
  assert.equal(describe(x).state,'exact');
  x.peerSupported=false;
  assert.equal(describe(x).state,'unavailable');
  x.side.ratingMethod='moves';
  assert.match(describe(x).fallback,/few comparable/);
  x.recorded=0;
  assert.match(describe(x).fallback,/No valid rating/);
  x.side.ratingMoves.pop();
  assert.equal(describe(x).state,'unavailable');
});
test('short, forced, missing and mixed builds',()=>{
  const x=example(9);
  assert.equal(describe(x).state,'short');
  const y=example();
  y.side.ratingMoves.push({eligible:false});
  assert.equal(describe(y).first,12);
  y.side.ratingMoves[0].engine='sf18';
  assert.equal(describe(y).estimate,null);
  y.side.complete=false;
  assert.equal(describe(y).state,'unavailable');
});
test('SF18 context never switches evidence after returning from Moves only',()=>{
  const x=example();x.build='nnue';
  x.side.ratingMoves.forEach(m=>m.engine='sf18');
  assert.equal(describe(x).first,4);
  x.side.ratingMethod='moves';
  assert.equal(describe(x).first,12);
  x.side.ratingMethod='context';x.side.ratingMoves=[];
  assert.equal(describe(x).first,4);
});
