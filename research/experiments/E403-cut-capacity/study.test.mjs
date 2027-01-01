import test from 'node:test';
import assert from 'node:assert/strict';
import {benefit,capacity,group,safePrefixes} from './capacity.mjs';
function r(i,B,H,y,rich,take=true,fold=0){
  return {i,B,H,y,rich,actions:{rich:take?H:B},sample:'general',fold};
}
test('first protected score blocks a whole tied set only in its own eligible cell',()=>{
  const rows=[r(0,1200,900,740,-1),r(1,1200,900,700,1),r(2,1200,950,1175,1),
    r(3,1200,900,780,1,true,1),r(4,1100,900,775,2),r(5,1200,1190,1300,-2,false)];
  assert.deepEqual([...safePrefixes(rows)].sort(),[0,3,4]);
  assert.deepEqual([...safePrefixes(rows.reverse())].sort(),[0,3,4]);
});
test('oracle respects floor, rounding and the option of declining',()=>{
  assert.equal(benefit(r(0,1200,950,840,1),true),250);
  assert.equal(benefit(r(1,1200,850,975,1),true),200);
  assert.equal(benefit(r(1,1200,850,975,1),false),225);
  assert.equal(benefit(r(2,1200,900,1200,1),true),0);
  assert.equal(benefit(r(3,1200,1190,800,1,false),false),0);
});
test('best count can beat selected people, exact equality attains a target',()=>{
  const rows=[r(0,1200,1100,810,1),r(1,1200,900,840,2,false)];
  const c=capacity(rows,new Set([0]),150,true);
  assert.equal(c.minimum,1);assert.equal(c.sameCount,150);assert.equal(c.samePeople,50);
  assert.equal(c.prefix,50);
  assert.equal(capacity(rows,new Set(),201,true).minimum,null);
});
test('one step can repair overshooting without repairing further cuts',()=>{
  const rows=[r(0,1200,900,1100,1),r(1,1200,1100,1230,2)];
  const a=group(rows,true);
  assert.equal(a.original.worse,2);assert.equal(a.step.worse,1);
  assert.equal(a.step.further,1);assert.equal(a.step.large,0);
  assert.equal(a.close.step.worse,1);assert.equal(a.far.step.worse,0);
});
test('a change crossing a display boundary can be smaller than fifty raw points',()=>{
  const rows=[r(0,1176,1174,1190,1)];
  assert.equal(group(rows,false).step.gain,-2);
  assert.equal(group(rows,true).step.gain,-30);
});
