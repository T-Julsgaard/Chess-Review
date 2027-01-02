import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blocks,assign,extreme,bounds,rowsFor,analyze,witness} from './quotas.mjs';

function example(i,y,cost,extra={}){
  const data=[];
  data[i]={x:[0,0,0,0,0,0,0,180,2]};
  return rowsFor(data,[{i,y,cost,R:1200,v:1150,pred:{summary:i,clock:-i},clock:true,fold:0,...extra}])[0];
}

test('quota uses clock availability and fold even when all other controls removed',()=>{
  const rows=[example(0,800,true),example(1,1510,false,{R:1213}),
    example(2,910,false,{R:1300,v:1250}),example(3,1100,true,{clock:false}),
    example(4,1100,true,{fold:1}),{...example(5,1250,true),inc:1}];
  assert.deepEqual(['exact','rank','control','pooled'].map(f=>blocks(rows,f).length),[5,4,4,3]);
  assert.throws(()=>blocks(rows,'truth'));
});
test('selection respects ties, zero and full quotas and ignores evaluation labels',()=>{
  const cell=[example(0,1550,true),example(1,930,false)];
  assert.deepEqual(assign(cell).map(t=>t.selected.clock),[true,false]);
  assert.deepEqual(assign(cell).map(t=>t.selected.summary),[false,true]);
  cell[1].pred.summary=0;
  cell[0].y=700;
  assert.deepEqual(assign(cell.reverse()).map(t=>t.selected.summary),[false,true]);
  for(const cost of [true,false])assert(assign(cell.map(t=>({...t,cost}))).every(t=>t.selected.clock===cost));
});
test('exact optima agree with enumerating all two-recipient allocations',()=>{
  const cell=[example(0,1300,true),example(1,910,false),example(2,1180,true),example(3,1150,false)];
  for(const f of [t=>t.grid.gain,t=>Number(t.grid.further),t=>t.y>=1000?t.raw.gain:0]){
    const all=cell.flatMap((t,i)=>cell.slice(i+1).map(z=>f(t)+f(z)));
    assert.equal(extreme(cell,2,f,true),Math.max(...all));
    assert.equal(extreme(cell,2,f,false),Math.min(...all));
  }
  assert.throws(()=>extreme(cell,5,()=>1,true));
});
test('optimistic band limits allow assigning slots outside the band at zero contribution',()=>{
  const cell=[example(0,1510,true),example(1,800,false)];
  assert.equal(bounds([cell],'midHigh').grid.maxGain,0);
  assert.equal(bounds([cell],'midHigh').minCuts,0);
  assert.equal(bounds([[cell[0]],[cell[1]]],'midHigh').grid.maxGain,-50);
  assert.deepEqual(bounds([cell],'below'),{n:0});
});
test('differentiate low starts, rounded matches, and overshooting on raw only',()=>{
  const cell=[example(0,1200,true),example(1,1185,true),example(2,1174,true,{R:1177,v:1126})];
  const a=bounds([cell],'general');
  assert.equal(a.grid.minFurther,1);
  assert.equal(a.grid.minProtected,2);
  assert.equal(a.raw.minWorse,3);
  assert.equal(a.grid.minWorse,2);
  assert.equal(witness([cell]).abstain,3);
});
test('joint witness counts necessary abstentions and preserves safe beginner recipients',()=>{
  const rows=[example(0,1540,true),example(1,1550,true),example(2,910,true),example(3,710,false)];
  const w=witness([rows]);
  assert.equal(w.cuts,2);
  assert.equal(w.abstain,1);
  assert(w.retained);
  assert.equal(w.groups.lower.cuts,1);
  assert.equal(w.groups.below.cuts,1);
  assert.equal(w.groups.midHigh.cuts,0);
  const a=analyze(rows,'exact');
  assert.equal(a.movableCuts,3);
  assert.equal(a.groups.midHigh.bound.grid.minFurther,1);
  assert.equal(a.groups.general.expected.grid,0);
});
test('releasing rank constraints can eliminate forced harm without reducing volume',()=>{
  const rows=[example(0,1410,true),example(1,730,false,{R:1150,v:1100})];
  const exact=analyze(rows,'exact'),pooled=analyze(rows,'pooled');
  assert.equal(exact.singletonCuts,1);
  assert.equal(exact.forcedHolds,1);
  assert.equal(exact.safe.abstain,1);
  assert.equal(pooled.safe.abstain,0);
  assert.equal(pooled.groups.general.bound.grid.minWorse,0);
});
