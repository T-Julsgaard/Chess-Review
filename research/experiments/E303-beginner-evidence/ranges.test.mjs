import test from 'node:test';
import assert from 'node:assert/strict';
import {fit,radius,check,warning,gate} from './ranges.mjs';

test('one-based residual rank and low-support fallback',()=>{
  const values=Array.from({length:100},(_,i)=>i);
  assert.equal(radius(values.reverse()),90);
  assert.throws(()=>radius(values.slice(1)));
  const rows=values.map(x=>{const s={plain:1200,strength:1200,shipped:1200};return {rating:1200+x,sf19:s,sf18:s}});
  const model=fit(rows);
  assert.deepEqual(model.sf19.plain.bands[1],{n:100,value:90,fallback:false});
  assert.equal(model.sf18.strength.bands[0].fallback,true);
  const a=check(rows,model);
  assert.equal(a.sf18.strength.local.covered,91);
  assert.equal(a.sf19.plain.global.tooLow,9);
  assert.equal(gate({general:{strength:a},all:{strength:a},below:{strength:check([],model)},
    lower:{strength:a},midLow:{strength:a},midHigh:{strength:a}}).sf19.plain.local.status,'unresolved');
  rows[0].sf19.plain=1100;
  assert.equal(check(rows,model).sf19.plain.worseLow,1);
});
test('small samples remain unresolved despite apparent large gains',()=>{
  const event={comparable:100,up100:90,median:150,crossed:20};
  const group={evidence:{sf19:{warn:{long:event}}}};
  assert.equal(warning(group,101).status,'unresolved');
  assert.equal(warning(group,100).status,'pass');
  assert(warning(group,100).lower<.9);
  event.crossed=19;
  assert.equal(warning(group,100).status,'fail');
});
