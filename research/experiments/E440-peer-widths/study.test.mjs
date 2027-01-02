import {test} from 'node:test';
import assert from 'node:assert/strict';
import {kept,crossing,stability,measure,screens} from './widths.mjs';

const g={base:[.04,.05],beginner:[.16,.13]};
test('abrupt rule uses the old comparison at the upper endpoint',()=>{
  assert.equal(kept(g,999,1000,1000),false);
  assert.equal(kept(g,1000,1000,1000),true);
  assert.equal(crossing(g,0),0);
});
test('half weight and exact ties are handled on both scales',()=>{
  assert.equal(kept(g,1049,1000,1100),false);
  assert.equal(kept(g,1050,1000,1100),true);
  assert.equal(kept({...g,beginner:[.16,.16]},1050,1000,1100),false);
  assert.equal(crossing(g,100),50);
});
test('binary search agrees with every adjacent point on a small exhaustive grid',()=>{
  for(const a of [0,.02,.1])for(const b of [0,.08,.10,.11,.14,.5,1]){
    for(let w=0;w<70;w++){
      const v={base:[a,.01],beginner:[b,.05]};
      const choices=Array.from({length:w+2},(_,i)=>kept(v,i-1,0,w));
      const first=choices.findIndex(Boolean);
      assert(choices.slice(first).every(Boolean));
      assert.equal(crossing(v,w),first===0?null:first-1);
    }
  }
});
test('equal crossings and insensitive cases counted once',()=>{
  assert.deepEqual(stability([g,g,{...g,beginner:g.base}],100),{peak:2,offset:50,changed:2});
});
test('weights count useful flags, starting band sets net and actual rating sets decision',()=>{
  const rows=[{...g,idx:1,y:1049,first:999,w:1,side:'other'},
    {...g,idx:2,y:1050,first:1030,w:4,side:'other'},
    {...g,idx:2,y:1047,first:1045,w:4,side:'clean'}];
  const r=measure(rows,1000,1100,stability(rows,100));
  assert.equal(r.retention,.8);assert.equal(r.local,2);assert.equal(r.fixed,1);
  assert.deepEqual(r.net,[0,-1,1,0,0,0]);
  assert.deepEqual(screens(r,[0,0]),{beginner:true,intermediate:true,balance:true,eligible:false,stronger:false});
});
test('one intermediate loss cannot be offset by another band',()=>{
  const r={clean:[2,2],net:[0,1,-1,1],retention:1};
  assert.equal(screens(r,[3,3]).eligible,false);
  r.net[2]=0;r.retention=.9;assert.equal(screens(r,[3,3]).stronger,true);
})
