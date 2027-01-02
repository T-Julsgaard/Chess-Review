import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pattern,ceiling,match,compatible} from './patterns.mjs';
const row=(id,clean,peak,rate,n=20,v=.05)=>({id,clean,x:{peak,rate,n},base:[v,v]});
const keys=['peak','rate'];
test('normalized concentration boundaries and zero support',()=>{
  assert.equal(pattern([0,0]),null);
  assert.equal(pattern([0,.5,0]).concentration,1);
  assert.equal(pattern([.5,.5,.5]).spread,1);
  assert.equal(pattern([.3,.3,0,0]).rate,.5);
  assert.equal(pattern([.3,.3,0,0]).product,.15);
  assert.throws(()=>pattern([-1,1]));
});
test('ties block selection, including across simultaneous features',()=>{
  const a=[row(0,true,.8,.2),row(1,false,.8,.2),row(2,false,.9,.1),row(3,false,.7,.3)];
  const v=ceiling(a,keys);
  assert.equal(v.safe,2);assert.equal(v.maxRise,1);assert.equal(v.maxFall,1);
  assert.equal(v.heldClean,1);assert.equal(v.heldUseful,2);
});
test('remove both games when leaving a player out',()=>{
  const a=[row(0,true,.8,.2),row(0,false,.7,.1),row(1,false,.9,.1)];
  const v=ceiling(a,keys);
  assert.equal(v.safe,1);assert.equal(v.heldUseful,2);assert.equal(v.maxRise,0);
});
test('exact upper bound equals exhaustive monotone selection on a grid',()=>{
  const points=[[0,0],[0,1],[1,0],[1,1],[1,2],[2,1]];
  for(let mask=0;mask<64;mask++){
    const a=points.map(([x,y],i)=>row(i,!!(mask&(1<<i)),x,y));
    let best=0;
    for(let s=0;s<64;s++){
      const inside=i=>!!(s&(1<<i));
      if(a.some((p,i)=>inside(i)&&(p.clean||a.some((q,j)=>!inside(j)&&keys.every(k=>q.x[k]>=p.x[k])))))continue;
      best=Math.max(best,a.filter((r,j)=>inside(j)).length);
    }
    assert.equal(ceiling(a,keys).safe,best);
  }
});
test('inclusive opportunity and percentile constraints',()=>{
  const r=row(1,true,.8,.5);
  assert(compatible(r,row(2,false,.1,.2,30,.08)));
  assert(!compatible(r,row(2,false,.8,.5,31)));
  assert(!compatible(r,row(2,false,.8,.5,20,.081)));
});
test('maximum matching revisits first assignment and never reuses a player',()=>{
  const rows=[row(0,true,.2,.3,20),row(1,true,.2,.3,14),
    row(2,false,.2,.3,19),row(3,false,.2,.3,29)];
  assert.equal(match(rows).length,2);
  assert.equal(match(rows.slice().reverse()).length,2);
});
test('dual contributors are paired together or excluded completely',()=>{
  const rows=[row(1,true,.2,.3,40),row(1,false,.2,.3,20),row(2,true,.2,.3,20)];
  assert.equal(match(rows).length,0);
  rows[0].x.n=20;
  const pairs=match(rows);
  assert.equal(pairs.length,1);assert.equal(pairs[0][0].id,1);
})
