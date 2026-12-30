import test from 'node:test';
import assert from 'node:assert/strict';
import {match,primary,methods,interval,separation,eventPair,report} from './metrics.mjs';
function row(rate,moves,adjustedMoves,realized=0){
  return {start:'lower',outcome:0,rating:900,tactics:{rate,realized,missed:0,offered:0},
    sf18:{moves,adjustedMoves,peer:moves,adjustedPeer:adjustedMoves,
      strength:1000,plain:1050,extraPlain:1000,extra:950,shipped:1100,effective:180}};
}
test('net separation rewards fixing an inversion twice, with correct tail direction',()=>{
  const a=row(0,.1,.7),b=row(.1,.9,.5,1);
  const x=separation([[a,b]],'sf18',methods[0],true);
  assert.equal(x.ci.gain,2);assert.equal(x.old.cleanerLow,1);assert.equal(x.old.worseHigh,1);
  assert.equal(x.next.separated,1);assert.equal(x.reverseChange,-1);
  assert.deepEqual(eventPair([b,a,a]),[a,b]);
  assert.equal(primary([[a,b,a]],'sf18',methods[0],['lower']).status,'unresolved');
  assert.equal(interval([]),null);assert.throws(()=>interval([3]));
});
test('a band-specific tail failure vetoes an overall gain',()=>{
  const gain=[row(0,.4,.7),row(.1,.4,.3),row(.01,.5,.5)];
  const harm=[row(0,.5,.1),row(.1,.5,.1),row(.01,.5,.5)].map(x=>({...x,start:'below'}));
  const groups=[...Array(90).fill(gain),...Array(30).fill(harm)];
  const x=report(groups,'sf18',['lower','below','midLow']);
  assert(x.peer.overall.ci.lower>0);assert.equal(x.peer.status,'fail');
  assert(x.peer.failures.includes('tails below'));assert.equal(x.peer.byBand.midLow.n,0);
  assert.equal(x.moves.observedSameOutcome.n,0);
  assert.equal(primary(groups.slice(0,90),'sf18',methods[0],['lower']).status,'pass');
});
test('matched comparisons exclude shared players, mismatched bands and timing',()=>{
  const x=(person,firstDiscounted,at=10)=>({person,start:'lower',rating:930,
    sf18:{firstDiscounted,first:{at,best:.5,loss:.4},initialLegal:3}});
  const a=[x(1,5),x(1,0),x(2,0,4),{...x(3,0),start:'below'},x(4,0,11),x(5,6)];
  const {pairs}=match(a,'sf18');
  assert.deepEqual(pairs,[[a[0],a[4]]]);
});
