import test from 'node:test';
import assert from 'node:assert/strict';
import {prefixes,combine,savings,analyze} from './limits.mjs';
function r(y,pace,fold=0,B=1200,H=700){
  return {y,pace,fold,B,H,cell:[fold,B,H].join(':')};
}
test('visible reductions have a minimum size even for a near tie',()=>{
  assert.equal(savings(r(1199,0)),-48);
  assert.equal(savings(r(1200,0)),-50);
  assert.equal(savings(r(975,0)),200);
  assert.equal(savings(r(550,0)),500);
  assert.throws(()=>savings(r(1200,0,0,1200,1200)));
});
test('ties enter together and the empty prefix stays available',()=>{
  const a=[r(650,0),r(1210,0),r(900,1)];
  assert.deepEqual(prefixes(a,'pace'),[
    {cost:0,below:0,lower:0,joint:0},
    {cost:1,below:500,lower:0,joint:500},
    {cost:1,below:500,lower:300,joint:800}]);
});
test('dynamic program matches the product of all cutoffs including unattainable costs',()=>{
  const lists=[[r(700,0),r(1200,.2),r(1400,.2),r(900,.3)],
    [r(900,.1),r(650,.2),r(1700,.4)],[r(740,.2),r(900,.2)]].map(g=>prefixes(g,'pace'));
  for(const k of ['below','lower','joint']){
    const brute=Array(4).fill(-Infinity);
    for(const a of lists[0])for(const b of lists[1])for(const c of lists[2]){
      const cost=a.cost+b.cost+c.cost;
      brute[cost]=Math.max(brute[cost],a[k]+b[k]+c[k]);
    }
    assert.deepEqual(combine(lists,k),brute);
  }
  assert.equal(combine([lists[0]],'joint')[1],-Infinity);
});
test('a different cutoff per fold can avoid a blocker',()=>{
  const a=analyze([r(1200,.1),r(720,.2,1),r(900,.3,1)],'pace',
    {below:200,lower:100,joint:300});
  assert.equal(a.common.exact,1);assert.equal(a.common.bound,1);
  assert.equal(a.fold.bound,0);assert.equal(a.cell.bound,0);
});
test('a later cut can undo a prior benefit within the same beginner band',()=>{
  const xs=[r(700,.1,0,800,700),r(749,.2,0,750,650)];
  const g=analyze(xs,'pace',{below:100,lower:1,joint:101});
  assert.equal(g.common.limits.below.safe,100);
  assert.equal(g.common.bound,null);assert.equal(g.common.exact,null);
});
