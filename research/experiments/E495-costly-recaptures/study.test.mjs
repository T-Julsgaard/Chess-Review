import assert from 'node:assert/strict';
import test from 'node:test';
import {Chess} from '../../../lib/chess.js';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {choice,costly} from './recapture.mjs';
import {pool,link,audit} from './compare.mjs';

function position(line,fen){
  const b=fen?new Chess(fen):new Chess();
  let prev;
  for(const s of line){
    prev=b._moves().find(m=>uci(m)===s);
    assert(prev);
    b._makeMove(prev);
  }
  const legal=b._moves();
  return (a,c)=>choice(prev,legal,...[a,c].map(s=>legal.find(m=>uci(m)===s)));
}
test('only an immediate recapture disfavored by the engine counts',()=>{
  const f=position(['e2e4','d7d5','e4d5']);
  assert.equal(f('g8f6','d8d5'),true);
  assert.equal(f('d8d5','g8f6'),null);
  assert.equal(f('g8f6','b8c6'),false);
  assert.equal(position(['e2e4','d7d5'])('e4d5','e4d5'),null);
  assert.throws(()=>f('a1a8','d8d5'));
});
test('en passant uses the destination of the capturing pawn',()=>{
  const f=position(['e2e4','a7a5','e4e5','d7d5','e5d6']);
  assert.equal(f('g8f6','c7d6'),true);
  assert.equal(f('d8d6','e7d6'),null);
});
test('a promotion recapture counts while forced recaptures do not',()=>{
  const f=position(['b7b8'],'1R5k/Pr6/8/8/8/8/8/7K b - - 0 1');
  assert.equal(f('h1g1','a7b8n'),true);
  const a={to:11,captured:'p'};
  assert.equal(choice(a,[a],a,a),null);
  const b={...a};
  assert.equal(choice(a,[a,b],a,b),null);
});
test('both scales must clear the loss threshold',()=>{
  assert(costly(.1-1e-13,.1));
  assert(!costly(.099,.3));assert(!costly(.3,.099));
});
const empty={n:12,after:2,opportunities:0,losses:0,errors:3,takes:0,joint:0};
test('pool using exact within-game shuffle expectations and preserve absent exposure',()=>{
  const a={...empty,opportunities:2,takes:1,losses:1,joint:1};
  const b={...a,takes:2};
  const m=pool([a,b,empty]);
  assert.equal(m.rate,.5);assert.equal(m.expected,1.5);assert.equal(m.excess,.125);
  assert(m.informative);
  assert.equal(pool([empty,empty,empty]).rate,null);
  assert(!pool([empty,b,b]).informative);
  assert.throws(()=>pool([{...b,joint:0},a,b]));
});
const r=(i,extra={})=>({i,fold:0,drop:50,clock:true,R:1050,B:1100,H:900,
  overall:.1,opportunities:2,gain:50,rate:.5,excess:.25,...extra});
test('matching excludes missing opportunities and is independent of outcomes and row order',()=>{
  const rows=[r(1),r(2,{B:1200}),r(3,{B:1120}),r(4,{fold:1}),r(5,{clock:false}),
    r(6,{opportunities:0}),r(7,{drop:100}),r(8,{H:1100})];
  const ids=x=>link(x).map(p=>p.map(t=>t.i));
  assert.deepEqual(ids(rows),[[1,3]]);
  assert.deepEqual(ids(rows.reverse().map(t=>({...t,gain:-50}))),[[1,3]]);
});
test('discordant outcomes only, ties earn half, sparse evidence fails',()=>{
  const a=r(1),b=r(2,{gain:-20,rate:0,excess:0});
  const v=audit([[a,b],[a,a],[a,{...b,gain:0}],[b,a]]);
  assert.equal(v.n,2);
  assert.equal(v.estimates.rate.mean,1);
  assert.equal(v.estimates.overall.mean,.5);
  assert.equal(v.estimates.advantage.mean,.5);
  assert.equal(v.signal,false);
  assert.deepEqual(v,audit([[b,a],[a,a],[a,{...b,gain:0}],[a,b]]));
});
