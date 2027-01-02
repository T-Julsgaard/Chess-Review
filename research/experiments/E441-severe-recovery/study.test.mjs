import {test} from 'node:test';
import assert from 'node:assert/strict';
import {losses,route,frontier,strengths} from './severe.mjs';
const p=(w,cp)=>({score:{wdl:[w,0,1000-w],cp}});
const quiet=[p(500,0)],hit=[p(500,0),p(200,-320)];
const game=a=>losses(a.concat(Array(10-a.length).fill(quiet)));

test('repeat within first ten requires two distinct decisions',()=>{
  assert(!route(game([hit])).primary);
  assert(route(game([hit,hit])).primary);
  assert(!route(losses([hit,hit])).primary);
  assert(route(losses([hit,hit])).repeat);
});
test('both scales must drop on the same decision',()=>{
  const a=[p(500,0),p(100,0)],b=[p(500,0),p(500,-500)];
  const v=game([a,b,a,b]);
  assert(v.severe);assert(!route(v).primary);assert(!route(v).anyJoint);
});
test('later mistakes cannot retroactively enter the first ten',()=>{
  const v=losses([hit,...Array(9).fill(quiet),hit]);
  assert(!route(v).primary);assert(route(v).repeat);
  assert.equal(strengths(v).second,0);
});
test('already won and mate cases tracked outside the contested window',()=>{
  const x=[{score:{mate:2}},p(100,-400)];
  const v=game([x,x]);
  assert(v.severe&&v.lostMate);assert.equal(v.contested.length,8);
  assert(route(v).mate&&!route(v).primary);
});
test('outcomes, future moves, identities and tactical labels cannot affect switching',()=>{
  const v=game([hit,hit]);
  assert.deepEqual(route(v),route({...v,tactics:{adverse:999},result:0,account:99,y:100}));
});
test('a cleaner tie cannot be discarded when counting recoverable flags',()=>{
  const e=(s,clean)=>({clean,values:{peak:s}});
  const a=[e(.8,false),e(.7,true),e(.7,false),e(null,false),e(0,false)];
  assert.deepEqual(frontier(a,'peak',2),{eligible:3,safe:1,minHarm:1,bestNet:1});
  assert.equal(frontier(a.reverse(),'peak',3).minHarm,null);
});
test('prefix certificate agrees with exhaustive thresholds',()=>{
  for(let i=0;i<64;i++){
    const rows=[.9,.8,.8,.6,.4,.4].map((s,j)=>({values:{v:s},clean:!!(i&(1<<j))}));
    const z=[1,.9,.8,.6,.4].map(t=>rows.filter(r=>r.values.v>=t))
      .map(a=>[a.filter(r=>r.clean).length,a.filter(r=>!r.clean).length]);
    const v=frontier(rows,'v',2);
    assert.equal(v.safe,Math.max(...z.filter(([c])=>!c).map(a=>a[1])));
    assert.equal(v.minHarm,z.find(a=>a[1]>=2)?.[0]??null);
    assert.equal(v.bestNet,Math.max(...z.map(([c,o])=>o-c)));
  }
})
