import test from 'node:test';
import assert from 'node:assert/strict';
import {cuts,bands} from './cuts.mjs';
const row=(a,l,y=1000,general=true)=>({ratings:[y],general,direct:[a,a,a,l,l,l]});
test('distinguishes overshoots, already low, beneficial cuts and equal absolute errors',()=>{
  const r=[row(1100,1000),row(900,800),row(1100,700),row(1100,600),row(900,1100)];
  assert.deepEqual(cuts(r,'direct','raw',bands[0]),{name:'General sample',n:5,
    better:1,worse:2,same:1,further:1,total:4});
});
test('a rounded target tie can be an unchanged error after a further cut',()=>{
  const r=[row(1050,950,1025)];
  const shown=cuts(r,'direct','shown',bands[0]);
  assert.equal(shown.further,1);assert.equal(shown.same,1);
  assert.equal(cuts(r,'direct','raw',bands[0]).further,0);
});
test('supplements stay out of general and band edges are half-open',()=>{
  const r=[row(1100,900,800,false),row(900,800,799),row(2200,2100,2000)];
  assert.deepEqual(bands.map(b=>cuts(r,'direct','shown',b).n),[2,1,1,1,0,0,0,1]);
});
