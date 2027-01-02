import assert from 'node:assert/strict';
import test from 'node:test';
import {partitions} from './refit.mjs';
import {summary,spread,match,compare,inherited} from './stability.mjs';

test('each test fold receives four exclusions and neither exclusion can train',()=>{
  const sets=partitions();
  assert.equal(sets.length,10);
  for(const k of [0,1,2,3,4]){
    const seen=sets.filter(t=>t.held.includes(k));
    assert.equal(seen.length,4);
    for(const t of seen)assert.deepEqual([...t.held,...t.used].sort(),[0,1,2,3,4]);
    assert.equal(new Set(seen.map(t=>t.used.join())).size,4);
  }
});
const refits=a=>a.map((v,j)=>({fraction:v===null?null:v/100,gain:v??0,rank:900+j}));
test('a unanimous switch can still be sensitive to training membership',()=>{
  assert.equal(spread([1,1,1,1]),0);
  assert(Math.abs(spread([1,2,3,4])-Math.sqrt(5/3))<1e-12);
  assert(summary(refits([21,21,21,21])).stable);
  const x=summary(refits([1,1,2,100]));
  assert(x.unanimous&&!x.stable);
  assert(!summary(refits([-1,1,2,3])).unanimous);
  assert.throws(()=>spread([1,2,3]));
});
test('a missing opportunity is a zero, with negative signals kept distinct',()=>{
  const a=summary(refits([null,-2,2,8]));
  assert.equal(a.mean,2);assert.equal(a.lost,1);assert.equal(a.votes,2);assert(!a.stable);
});
const entry=(i,extra={})=>({i,gap:100,fold:2,clock:true,margin:.11,sd:i,rankSD:0,...extra});
test('matching excludes different supports, margins, gaps and folds and ignores labels',()=>{
  const pool=[entry(2),entry(0),entry(1),entry(3,{margin:.21}),entry(4,{clock:false}),entry(5,{gap:50}),entry(6,{fold:4})];
  const check=rows=>match(rows).map(pair=>pair.map(t=>t.i));
  assert.deepEqual(check(pool),[[0,1]]);
  assert.deepEqual(check(pool.map(t=>({...t,unsafe:t.i>2})).reverse()),[[0,1]]);
});
test('ties get half credit, discordant matched pairs alone contribute',()=>{
  const a=entry(0,{unsafe:false,margin:.12}),b=entry(1,{unsafe:true,margin:.13});
  const result=compare([[a,b],[a,a],[b,a]],'unsafe');
  assert.equal(result.n,2);assert(!result.pass);
  assert.equal(result.instability.low,1);assert.equal(result.rank.mean,.5);
  assert.equal(result.control.mean,0);assert.equal(result.advantage.high,1);
  assert.equal(compare([[a,a]],'unsafe').n,0);
});
test('baseline and additional cuts cannot be conflated',()=>{
  const rows=[{B:1000,pace:950,y:1100,value:900},{B:1000,pace:1050,y:1100,value:950}];
  assert.deepEqual(inherited(rows,'pace',true),{base:1,still:1,compounded:1,added:1});
  assert.throws(()=>inherited([{...rows[0],value:1100}],'pace',false));
});
