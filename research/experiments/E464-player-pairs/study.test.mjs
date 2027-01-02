import assert from 'node:assert/strict';
import test from 'node:test';
import {eligible,units,cohort,summary,compare} from './pairs.mjs';

const game=(rate,unsupported=false,n=20)=>({unsupported,tactics:{rate,n,adverse:rate*n},
  x:{shown:0},y:{shown:100*(1-rate)}});
test('ties retain the first maximum and the other tied pair',()=>{
  const games=[game(.1),game(0),game(0)];
  const t=eligible(games);
  assert.deepEqual(t.chosen,[games[1],games[0]]);
  assert.equal(t.tied[0][0],games[2]);
  assert.equal(t.smaller.length,0);
});
test('eligibility is inclusive with the original tolerance',()=>{
  const t=eligible([game(0),game(.05-1e-13),game(.1)]);
  assert.equal(t.pairs.length,3);assert.equal(t.smaller.length,2);
  assert.equal(eligible([game(.01),game(.02),game(.05)]).chosen,null);
});
test('cohorts preserve original designations with dynamic filters separate',()=>{
  const a=eligible([game(0),game(.05,true),game(.15)]);
  const b=eligible([game(0,true),game(.04),game(.06)]);
  const t=cohort([a,b],'incomplete');
  assert.equal(t.selected.length,1);assert.equal(t.common.length,0);
  assert.equal(t.direct.length,2);assert.equal(t.direct[0].length,2);
  const x=cohort([a,b],'exceptional');
  assert.equal(x.expanded[0].length,3);assert.equal(x.direct[0].length,1);
});
test('each player contributes the same mass despite different pair counts',()=>{
  const a=eligible([game(.1),game(.04),game(.16)]);
  const b=eligible([game(0),game(.04),game(.06)]);
  b.chosen[0].y.shown=-1;
  const r=compare(cohort([a,b],'all'),'x','y',()=>464);
  assert.equal(r.expanded.pairs,4);assert.equal(r.expanded.delta,0);
  assert.equal(r.common.n,1);assert.equal(r.remaining.delta,.5);
  assert.equal(r.difference.delta,0);
  assert.equal(r.tied.delta,null);
});
test('paired differences and missing outputs',()=>{
  const t=eligible([game(.1),game(.04),game(.16)]);
  t.chosen[1].y.shown=93;
  assert.equal(units(t.rest,'y'),6);
  assert.throws(()=>units(t.pairs,'missing'));
  assert.equal(compare(cohort([t],'all'),'x','y',()=>464).difference.delta,-.5);
});
test('whole-player bootstrap is deterministic and suppresses small cells',()=>{
  const values=Array.from({length:50},(_,i)=>i%2?-6:6);
  const a=summary(values,464);
  assert(a.ci[0]<0&&a.ci[1]>0);
  assert.deepEqual(a,summary(values,464));
  assert.equal(summary(values.slice(0,39),464).ci,null);
});
