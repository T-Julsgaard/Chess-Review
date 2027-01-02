import assert from 'node:assert/strict';
import test from 'node:test';
import {status,views,tally,screen,attach} from './safety.mjs';
test('every missed mate needs a proof, while an offer always excludes',()=>{
  const d={corrected:{missed:2,offered:0}};
  const proofs=[{depth:1},{depth:2}];
  assert.equal(status(d,proofs),'proved');
  assert.equal(status(d,[proofs[0],{depth:0}]),'unknown');
  d.corrected.offered=1;assert.equal(status(d,proofs),'offer');
  assert.throws(()=>status(d,[]));
});
test('primary, symmetric and event-free results are nested with no extra selections',()=>{
  const keys=['none','proved','unknown','offer'];
  const pairs=keys.flatMap(status=>keys.map(second=>[{status},{status:second}]));
  const n=k=>pairs.filter(views[k]).length;
  assert.equal(n('primary'),8);assert.equal(n('symmetric'),4);assert.equal(n('neither'),1);
  assert.equal(n('offer')+n('unknown')+n('primary'),16);
});
test('round the account independently and count a double opposite once',()=>{
  const g=(y,shown)=>({y,rms:{shown}});
  const t=tally([[g(1499,1200),g(1505,1800)],[g(1111,1100),g(1120,1100)]],'rms');
  assert.equal(t.low,1);assert.equal(t.otherHigh,1);assert.equal(t.opposite,1);
  assert.equal(t.same,1);assert.equal(t.agreement,.25);
});
test('intermediate protections are independent of beginner gains',()=>{
  const c=()=>({peer:{n:40,delta:.01,ci:[.001,.03]}});
  const group=()=>({all:c(),incomplete:c()});
  const a={lower:group(),midLow:group(),midHigh:group()};
  assert.equal(screen(a,'peer').pass,true);
  a.midHigh.incomplete.peer.delta=-.01;assert.equal(screen(a,'peer').pass,false);
  a.lower.incomplete.peer.n=39;assert.equal(screen(a,'peer').volume,false);
});
test('join rejects a proof bound to another ply or wrong game',()=>{
  const d={yBand:0,corrected:{missed:1},incidents:[{missed:'mate',ply:2}]};
  assert.throws(()=>attach([],[d],[{i:0,ply:3}]));
  assert.throws(()=>attach([],[d],[{i:1,ply:2}]));
});
