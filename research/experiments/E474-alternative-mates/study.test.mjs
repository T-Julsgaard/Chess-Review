import test from 'node:test';
import assert from 'node:assert/strict';
import {pinned} from '../E284-high-ratings/source.mjs';
import {search,verify,prove,move} from './proof.mjs';
import {report} from './analysis.mjs';
const {Chess}=await import(pinned('lib/chess.js'));
const queen='7k/5Q2/6K1/8/8/8/8/8 w - - 0 1';
const promo='7k/5Q2/6K1/8/8/8/p7/8 w - - 0 1';
test('prove both short horizons from the missed opportunity and restore the board',()=>{
  const b=new Chess(queen);
  assert.equal(prove(b,'f7f6').depth,1);
  assert.equal(prove(b,'f7f2').depth,2);
  assert.equal(b.fen(),queen);
  assert.throws(()=>prove(b,'f7g7'));
  assert.throws(()=>prove(new Chess(),'e2e4'));
});
test('verify every defense including all four promotions and reject missing or extra branches',()=>{
  const b=new Chess(promo),r=prove(b,'f7f2');
  b.move(move('f7f2'));
  assert.equal(r.depth,2);assert.equal(r.proof.length,5);
  assert.equal(r.proof.filter(t=>t.reply.startsWith('a2a1')).length,4);
  const fen=b.fen();
  verify(b,r.proof,2);
  assert.throws(()=>verify(b,r.proof.slice(1),2));
  assert.throws(()=>verify(b,[...r.proof,r.proof[0]],2));
  assert.throws(()=>verify(b,r.proof,1));
  assert.equal(b.fen(),fen);
});
test('stop on a claimable draw, including an intended defensive move',()=>{
  const b=new Chess(queen.replace('0 1','98 1'));
  assert.equal(prove(b,'f7f6').depth,0);
  const c=new Chess(queen);
  c.move(move('f7f6'));
  const r=search(c);
  const reply=move(r.proof[0].reply);
  c.move(reply);
  const next=c.fen();
  c.undo();
  c._incPositionCount(next);c._incPositionCount(next);
  assert.equal(search(c).depth,0);
  assert.throws(()=>verify(c,r.proof,1));
  assert.equal(c._getPositionCount(next),2);
});
test('stalemate is not mate, budget stop preserves board and counts',()=>{
  const dead=new Chess(queen.replace(' w ',' b '));
  assert(dead.isStalemate());assert.equal(search(dead).depth,0);
  const b=new Chess(promo);
  b.move(move('f7f2'));
  const fen=b.fen(),before={...b._positionCount};
  const r=search(b,15);
  assert.equal(r.nodes,15);assert.equal(r.stopped,true);assert.equal(r.depth,0);
  assert.equal(b.fen(),fen);assert.deepEqual({...b._positionCount},before);
});
test('first proof cannot certify every missed opportunity',()=>{
  const incidents=[{ply:1,missed:'mate'},{ply:3,missed:'large',large:true}];
  const d=[{sample:'general',yBand:1,marker:'added',result:1,end:'other',incidents}];
  const q=report(d,[{i:0,ply:1,depth:1,complete:1,proof:[{}],nodes:2,stopped:false},
    {i:0,ply:3,depth:0,complete:2,proof:null,nodes:30,stopped:false}]);
  assert.equal(q.general.added.first.verified,1);assert.equal(q.general.added.every,0);
  assert.equal(q.general.added.any,1);assert.equal(q.all.all.unresolved,1);
});
