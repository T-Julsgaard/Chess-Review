import test from 'node:test';
import assert from 'node:assert/strict';
import {primary,report,agreement} from './metrics.mjs';
function game(i,j){
  const improved=[.8,.6,.5][j],base=[.5,.4,.5][j];
  const v={moves:base,peer:base,newPeer:improved,newMoves:improved,recoveryMoves:base,recoveryPeer:base,
    effective:100,counts:{exact:0,decisions:10,flat:1},contextRating:1300,baseline:.6};
  return {person:i,general:true,start:'midLow',rating:1300,outcome:1,sf19:v,sf18:{...v},
    tactics:{rate:[0,.05,.01][j],realized:0,offered:0,missed:0}};
}
test('threshold ties, direction, sample size and aggregate support',()=>{
  const groups=Array.from({length:75},(_,i)=>[0,1,2].map(j=>game(i,j)));
  const x=report(groups,'sf19',['midLow']);
  assert.equal(x.moves.status,'pass');assert.equal(x.peer.all.gain,1);
  assert.equal(x.peer.sameOutcome.n,75);
  assert.equal(x.all.movesCount.flat,225);assert.equal(x.shipped.general.allSame,75);
  assert.equal(agreement(groups.flat()).newPeer.gap,0);
  const check=g=>primary(g,'sf19',['moves','recoveryMoves','newMoves'],['midLow']);
  assert.equal(check(groups.slice(1)).status,'unresolved');
  for(const [a,b] of groups){a.sf19.newMoves=.1;b.sf19.newMoves=.9}
  const bad=check(groups);
  assert.equal(bad.status,'fail');
  assert(bad.failures.includes('reverse')&&bad.failures.includes('extremes midLow'));
});
