import test from 'node:test';
import assert from 'node:assert/strict';
import {split,detail,classify,describe} from './crossings.mjs';
const cp=(n,p,move='a1b1')=>({packed:[move,n,null,p,0,1000-p]});
const strong=[cp(300,900),cp(-100,300,'a1c1')];
const small=[cp(100,900),cp(0,200,'a1c1')];
const narrow=[cp(300,550),cp(-100,300,'a1c1')];
test('fixed curve and engine WDL can independently prevent a flag',()=>{
  assert.equal(detail(strong).gate,'pass');
  assert.equal(detail(small).gate,'curve');assert.equal(detail(narrow).gate,'wdl');
  assert.equal(detail([small[0]]).gate,'both');
});
test('same move crossing can come from the best score alone',()=>{
  const r=classify({sf19:strong,sf18:narrow});
  assert(r.same);assert.equal(r.swap.source,'best');
  assert.equal(r.name,'sf19Only');assert.equal(r.curve,'both');assert.equal(r.wdl,'sf19Only');
  const v=describe([r]);assert.equal(v.best.equal,1);assert.equal(v.bestCredit,1);
});
test('direction is relative to the build passing the joint screen',()=>{
  const r=classify({sf19:[cp(300,900,'a1d1'),cp(280,800,'a1c1')],sf18:strong});
  assert(!r.same);assert.equal(r.name,'sf18Only');assert.equal(r.swap.source,'played');
  assert.equal(describe([r]).played.positive,1);
});
const points=(a,b)=>({best:{curve:a,wdl:a},played:{curve:b,wdl:b},x:a-b});
test('either and jointly necessary endpoint changes split credit equally',()=>{
  const no=points(.5,.4);
  const a=split(no,points(.8,.1)),b=split(no,points(.61,.29));
  assert.equal(a.source,'either');assert.equal(b.source,'joint');
  for(const x of [a,b])assert.equal(x.bestCredit,.5);
  assert.throws(()=>split(no,no));
});
test('mate values count in severity but not in centipawn offsets',()=>{
  const r=classify({sf18:small,sf19:[{packed:['a1b1',null,2]},strong[1]]});
  const v=describe([r]);
  assert.equal(v.best.n,0);assert.equal(v.best.mean,null);assert.equal(v.played.n,1);
  assert.equal(describe([]).best.mean,null);
});
