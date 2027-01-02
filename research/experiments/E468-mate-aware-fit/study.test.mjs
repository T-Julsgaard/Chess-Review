import assert from 'node:assert/strict';
import test from 'node:test';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {revise,unchanged} from './refit.mjs';

const game=(adverse,facts={})=>({tactics:{adverse,n:20,rate:adverse/20,realized:0,...facts},
  y:900,peerCombined:{shown:950},rankCombined:{shown:65},moves:{shown:1100}});
const history=games=>{
  const selected=pairIndices(games);
  return {games,ids:selected.all,exceptional:!!selected.exceptional};
};
test('remove only an identified mate label and keep previous scores and choice',()=>{
  const p=history([game(1,{mate:1}),game(0,{missed:1}),game(0)]);
  const r=revise(p,[1,0,0]);
  assert.equal(r.common,'opposite');assert.equal(r.pair,null);
  assert.equal(r.mate[0],r.earlier[1]);
  assert.equal(r.games[0].tactics.adverse,0);
  assert.equal(p.games[0].tactics.adverse,1);
  assert.equal(r.games[1].oldPeer.shown,950);
  unchanged([p],[r]);
  r.games[1].moves={shown:1000};
  assert.throws(()=>unchanged([p],[r]));
});
test('corrected eligibility can grow while controls stay fixed',()=>{
  const g=(v,facts={})=>({...game(0),tactics:{adverse:v,n:40,rate:v/40,realized:0,...facts}});
  const p=history([g(1,{mate:1}),g(2,{offered:1}),g(1)]);
  const r=revise(p,[1,0,0]);
  assert.equal(r.earlier,null);assert.deepEqual(r.ids,[0,1]);
  assert.equal(r.mate[0],r.pair[0]);assert.equal(r.exceptional,false);
});
test('preserve the original material pair when a newly clean game appears',()=>{
  const p=history([game(1,{mate:1}),game(0),game(2,{realized:1})]);
  const r=revise(p,[1,0,0]);
  assert.equal(r.material[0],r.games[1]);
  assert.equal(r.pair[0],r.games[0]);assert(r.exceptional&&r.previousExceptional);
});
test('reject invalid flags and unbound memberships',()=>{
  const p=history([game(1),game(0),game(2)]);
  assert.throws(()=>revise(p,[1,0,0]));
  assert.throws(()=>revise(p,[0,0]));
  assert.throws(()=>revise({...p,ids:[0,1]},[0,0,0]));
});
