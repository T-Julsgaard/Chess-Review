import test from 'node:test';
import assert from 'node:assert/strict';
import {measure} from './loss.mjs';

const move=(best,played=best)=>({best,played,loss:best-played,legal:30});
const drop=move(.35,.10),lost=move(.10),back=move(.25);
test('the fifth low decision activates the postgame adjustment, recovery restores all weight',()=>{
  const a=[drop,...Array(4).fill(lost)];
  assert.equal(measure(a).final,measure(a).quality);
  a.push(lost);
  assert.equal(measure(a).terminalCount,5);
  assert(Math.abs(measure(a).final-measure(a).adjusted)<1e-12);
  a.push(back);
  assert.equal(measure(a).final,measure(a).quality);
  assert.notEqual(measure(a).adjusted,measure(a).quality);
});
test('a later drop counts on its own and ambiguous choices retain full weight',()=>{
  const a=[drop,...Array(7).fill(lost),back,drop,move(.2,.15),...Array(5).fill(lost)];
  const x=measure(a);
  assert.equal(x.terminalStart,10);
  assert.equal(x.terminalCount,5);
  assert(Math.abs(x.final+.55/(a.length-3.75))<1e-12);
  assert(!measure(a.slice(0,-1)).sustained);
  assert(!measure([move(.34,.1),...Array(10).fill(lost)]).sustained);
});
