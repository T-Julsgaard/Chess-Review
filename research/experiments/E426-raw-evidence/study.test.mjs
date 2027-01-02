import test from 'node:test';
import assert from 'node:assert/strict';
import {observation,cells,pairs,allocation,permutation,interval} from './evidence.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

const sample=(i,v=0,m=1100,fold=0)=>observation({
  B:1200,H:1050,plain:1100+v,median:m,fold,y:700+i,
  decision:{plain:{protected:-.2}}
},'plain',i);

test('remainders and ordering are label free',()=>{
  const a=sample(1,-23);
  assert(!('y' in a));
  assert.equal(a.delta.R,-23);
  assert.equal(a.delta.mean,-23/4);
  assert.deepEqual(a,sample(1,-23));
});
test('fold and median strata, disjoint pairs, no dependence on input order within cells',()=>{
  const rows=[sample(0),sample(1,1),sample(2,-1),sample(3,3,1150),sample(4,4,1100,1)];
  assert.equal(cells(rows,true).length,3);
  assert.equal(pairs(cells(rows,false),false).length,6);
  assert.equal(pairs(cells(rows,true),false).length,3);
  assert.equal(pairs(cells(rows,true),true).length,1);
  assert.equal(pairs(cells(rows,false),true).length,2);
  assert.deepEqual(pairs(cells(rows,true),true),pairs(cells(rows,true).map(g=>g.slice().reverse().sort((x,y)=>x.order.localeCompare(y.order))),true));
});
test('exact swap expectation scores a correct and incorrect assignment',()=>{
  const a={...sample(0,5),y:1200},b={...sample(1,-5),y:1050};
  const v=allocation(a,b,'R');
  assert.equal(v.extra,100);assert.equal(v.order,1);assert.equal(v.choice,1);
  assert.equal(v.harm,0);assert.equal(v.randomHarm,.5);
  assert.deepEqual(v,allocation(b,a,'R'));
  assert.equal(allocation(a,b,'H').choice,.5);
  assert.equal(allocation(a,b,'H').extra,0);
  assert.equal(allocation({...a,y:1050},{...b,y:1200},'R').extra,-100);
});
test('perfect ordering need not help either player',()=>{
  const v=allocation({...sample(0,5),y:1040},{...sample(1,-5),y:950},'R');
  assert.equal(v.order,1);assert.equal(v.choice,null);
  assert.equal(v.value,-100);assert.equal(v.extra,0);
});
test('rate-preserving controls include unpaired people and singletons',()=>{
  const rows=[[{...sample(0,10),y:1200},{...sample(1),y:1050},{...sample(2),y:1090}],
    [{...sample(3,5,1150),y:1050}]];
  const v=permutation(rows,'R',display);
  assert.equal(v.raised,2);assert.equal(v.n,4);assert.equal(v.mixed,3);
  assert.equal(v.total,0);assert.equal(v.harm,1);
  assert(Math.abs(v.randomHarm-5/3)<1e-8);
  assert(Math.abs(v.extra-400/3)<1e-8);
});
test('resampling is deterministic and does not invent singleton intervals',()=>{
  assert.equal(interval([1]).lower,null);
  assert.deepEqual(interval([0,1,1,0],100),interval([0,1,1,0],100));
  assert.equal(interval([.5,.5],100).upper,.5);
});
