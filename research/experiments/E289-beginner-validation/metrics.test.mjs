import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tails,interval,independent,evaluate} from './metrics.mjs';
const a=(id,band='below800')=>{
  function side(good){
    const rating=band==='ordinary'?1300:700,score=good?.8:.2;
    const x={shipped:1400,strength:1100,plain:1090,first:1050,firstPlain:1040,extra:990,extraPlain:980,
      current:.4,baseline:.5,moves:score,context:score,local:score,peers:181,radius:36};
    return {rating,sf18:{...x},sf19:{...x},risk:.17,extraRisk:.37,
      tactics:{rate:good?.05:.1,n:20,adverse:good?1:2,drop:1,missed:good?0:1,taken:0,available:good?0:1,
        mate:0,missedMate:0,offeredMate:0}};
  }
  return {id,outcome:id%3/2,band,rows:[side(false),side(true)]};
};
test('tail error counts both extremes without cancellation',()=>{
  const x=[.8,.9,.5,.5,.5].map(v=>({v}));
  assert.deepEqual(tails(x,'v'),{n:5,high:2,low:0,error:.4});
});
test('compare matched players rather than individual positions or games',()=>{
  const pairs=[a(0),a(1),a(2)];
  pairs[0].rows.reverse();pairs[1].rows[0].tactics.rate=.09;
  const r=independent(pairs,'sf18','current','moves');
  assert.equal(r.eligible,2);assert.equal(r.ci.gain,.5);
  assert.equal(r.proposed.both,2);assert.equal(r.current.order,.5);
  assert.equal(r.primary,'unresolved');assert.equal(r.byOutcome.draw.proposed.n,0);
  assert.equal(r.byOutcome.win.proposed.n,1);assert.equal(r.byOutcome.loss.proposed.n,1);
});
test('guards can fail despite a positive paired primary contrast',()=>{
  const groups=[a(0,'ordinary'),...Array.from({length:50},(_,i)=>a(i+1))];
  const r=evaluate(groups);
  const x=r.strength.sf19.tests.first;
  assert.equal(x.ci.n,50);assert.equal(x.ci.gain,50);assert.equal(x.primary,'pass');
  assert(x.failures.includes('ordinary'));
  assert.equal(r.peers.sf18.primary,'unresolved');
  assert.equal(r.independent.length,5);
  assert.throws(()=>evaluate([groups[0],groups[0]]));
});
test('adjusted intervals include original ones and keep deterministic sampling',()=>{
  const values=[-1,0,1,1,1,1,1],avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
  const r=interval(values,avg);
  assert(r.expanded11[0]<=r.original9[0]&&r.expanded11[1]>=r.original9[1]);
  assert.deepEqual(r,interval(values,avg));
});
