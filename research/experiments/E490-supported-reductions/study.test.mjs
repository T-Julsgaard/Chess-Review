import test from 'node:test';
import assert from 'node:assert/strict';
import {proposals,prepare,matched,retention} from './support.mjs';

test('only the magnitude supported by every forecast survives',()=>{
  assert.deepEqual(proposals(1200,1050,[1040,1150,1100,980]),
    {original:1050,veto:1200,direction:1050,closest:1150});
  assert.equal(proposals(1200,1050,[980,1200,1000,1130]).closest,1200);
  assert.equal(proposals(1200,1050,[980,1210,1000,1130]).direction,1200);
  assert.equal(proposals(1200,1050,[980,970,1000,1030]).closest,1050);
  assert.throws(()=>proposals(1200,1050,[980,970,1000]));
});
test('upward and unchanged originals cannot move',()=>{
  for(const z of [1200,1350])for(const x of Object.values(proposals(1200,z,[900,1400,950,1150])))
    assert.equal(x,z);
});
test('a refit switching to history uses its own original rank and eligibility',()=>{
  const data={clock:[true],held:[{B:1200,H:900,pace:1050,decision:{pace:{protected:.2}},y:1275,fold:2}],
    deletions:[[.2,-.3,.1,.4].map(fraction=>({pace:{rank:1100,fraction,gain:fraction*200}}))]};
  const a=prepare(data,'pace','switch')[0];
  assert.equal(a.forecasts.original,900);
  assert.equal(a.forecasts.closest,1100);
  data.held[0].y=780;
  assert.deepEqual(prepare(data,'pace','switch')[0].forecasts,a.forecasts);
  data.deletions[0][1].pace.fraction=null;
  assert.throws(()=>prepare(data,'pace','rank'));
});
test('matching uses only original forecasts, support and fold',()=>{
  const make=(i,delta={})=>({B:1200,drop:100,fold:2,clock:true,margin:110-i,i,...delta});
  const pool=[make(0),make(1,{unsafe:true}),make(2,{B:1150}),make(3,{clock:false}),make(4,{fold:3}),make(5,{drop:50})];
  assert.deepEqual(matched(pool).map(p=>p.map(x=>x.i)),[[1,0]]);
  assert.deepEqual(matched(pool.map(t=>({...t,unsafe:!t.unsafe}))).map(p=>p.map(x=>x.i)),[[1,0]]);
});
test('harm and benefit shrinkage separate removed and retained cuts',()=>{
  const make=(y,value)=>({B:1100,y,value,forecasts:{original:950}});
  const r=retention([make(1300,1100),make(1350,1000),make(1100,950),make(900,1100),make(920,1000)],true);
  assert.deepEqual(r,{unsafe:3,removed:1,shortened:1,unchanged:1,harmBefore:450,harmAfter:250,
    helpful:2,helpRemoved:1,helpShortened:1,before:300,after:100});
  assert.throws(()=>retention([make(1400,850)],true));
});
