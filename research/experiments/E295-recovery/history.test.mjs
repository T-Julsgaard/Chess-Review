import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate,history} from './history.mjs';
import {interval} from './paired.mjs';

const game=(d,p=1200)=>({plain:p,strength:p+20,extraPlain:p-d,extra:p+20-d});
test('continuous at the two former boundaries and zero for one isolated signal',()=>{
  const pred=(d,p)=>estimate([game(d,p),game(d,p),game(90,p)]);
  for(const [d,p] of [[50,1100],[80,1200],[75,1200],[70,1600]]){
    const a=pred(d-.001,p-.001),b=pred(d+.001,p+.001);
    assert(Math.abs(a.gradual-b.gradual)<.01);
  }
  assert.equal(estimate([game(0),game(0),game(150)]).gradual,1220);
  assert.equal(pred(90,1400).gradual,1375);
  assert.equal(pred(90,1400).noClocks,1355);
  assert.equal(pred(90,1600).gradual,1620);
  assert.equal(pred(90,490).gradual,420);
});
test('general and intermediate harm veto a beginner gain',()=>{
  const bands=['below','lower','midLow','midHigh','upper'];
  const groups=bands.slice(0,4).flatMap(start=>Array(50).fill(Array(3).fill({
    start,general:start==='midLow',rating:start==='below'?700:1250,sf19:game(120)})));
  const x=history(groups,'sf19',bands);
  assert.equal(x.byBand.below.ci.gain,120);
  assert.equal(x.general.alreadyLow,50);
  assert(x.failures.includes('general')&&x.failures.includes('midLow error'));
  assert.equal(x.status,'fail');
});
test('one observation per player, no spurious interval for empty slices',()=>{
  assert.equal(interval([]),null);
  assert.deepEqual(interval([1,1]),{players:2,gain:1,lower:1,upper:1});
  assert.deepEqual(interval([1,-1]),{players:2,gain:0,lower:-1,upper:1});
});
