import test from 'node:test';
import assert from 'node:assert/strict';
import {identify,report} from './metrics.mjs';
const m=(bestExpected,played=bestExpected)=>({bestExpected,played,loss:bestExpected-played});
const base=n=>Array.from({length:n},()=>m(.5));
const f=[...base(8),m(.35,.1),m(0),m(0),m(0)];
test('final zeros count at both inclusive thresholds',()=>{
  const x=identify(f);
  assert(x.warn&&x.approx&&!x.recovered);
  assert.equal(x.tail,3);
  assert(!identify([m(.7),...f]).warn);
  assert(!identify(f.slice(0,-1)).warn);
  assert(!identify(f.slice(9)).warn);
});
test('opportunity, recovery and no direct predecessor are distinct',()=>{
  const a=identify([...f.slice(0,-1),m(.1)]);
  assert(!a.warn&&a.approx&&!a.recovered);
  const b=identify([...f,m(.25),m(0),m(0),m(0),m(0),m(0)]);
  assert(!b.warn&&b.recovered);
});
test('missing prefixes stay out of changes and engine disagreement is counted',()=>{
  const sf19={...identify(f),moves:{before:null,after:1200},context:{before:950,after:1050}};
  const sf18={...identify(base(12))};
  const r=report([{person:1,result:.5,rating:1000,sf19,sf18}]);
  assert.equal(r.warn.different,1);assert.equal(r.warn.either.draws,1);
  assert.equal(r.sf19.warn.moves.comparable,0);
  assert.equal(r.sf19.warn.moves.mean,null);
  assert.equal(r.sf19.warn.context.crossed,1);
  assert.equal(r.sf19.warn.long.comparable,0);
});
