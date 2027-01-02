import test from 'node:test';
import assert from 'node:assert/strict';
import {pinned} from '../E284-high-ratings/source.mjs';
import {move} from '../E474-alternative-mates/proof.mjs';
import {attempt,verify,solve,checkResult,position} from './proof.mjs';
import {select,tally} from './jobs.mjs';

const {Chess}=await import(pinned('lib/chess.js'));
const queen='7k/5Q2/6K1/8/8/8/8/8 w - - 0 1';
const promo='7k/5Q2/6K1/8/8/8/p7/8 w - - 0 1';
function board(fen=queen){
  const b=new Chess(fen);b.move(move('f7f2'));return b;
}
test('checks-only search and public replay produce a verified continuation',()=>{
  const b=board(),fen=b.fen(),r=solve(b,0);
  assert(r.proof);assert.equal(checkResult(board(),r,0).longest,2);
  assert.equal(b.fen(),fen);assert.throws(()=>checkResult(board(),r,2));
  assert.throws(()=>verify(b,r.proof,1));
});
test('include all promotions, prohibit missing defense, duplicate or corrupted moves',()=>{
  const b=board(promo),r=attempt(b,{depth:2,checks:false,max:50000});
  assert.equal(r.proof.filter(t=>t.reply.startsWith('a2a1')).length,4);
  assert(verify(board(promo),r.proof,2).branches>=5);
  assert.throws(()=>verify(b,r.proof.slice(1),2));
  assert.throws(()=>verify(b,[...r.proof,r.proof[0]],2));
  r.proof[0].answer.win='e1e8';assert.throws(()=>verify(b,r.proof,2));
});
test('budget stop restores board and repetition counters with no partial claim',()=>{
  const b=board(promo),fen=b.fen(),c={...b._positionCount};
  for(const max of [1,32,100]){
    const a=attempt(b,{depth:5,checks:false,max});
    assert.equal(a.trials,max);assert(a.stopped);assert.equal(a.proof,null);
    assert.equal(b.fen(),fen);assert.deepEqual({...b._positionCount},c);
  }
  assert.throws(()=>checkResult(b,{proof:null,passes:[],complete:0},0));
});
test('stalemate, intended repetition and fifty-move draws do not prove a win',()=>{
  const options={depth:3,checks:false,max:10000};
  const dead=new Chess(queen.replace(' w ',' b '));
  assert(dead.isStalemate());assert.equal(attempt(dead,options).proof,null);
  assert.equal(attempt(board(queen.replace('0 1','98 1')),options).proof,null);
  const b=board(),r=attempt(b,options);
  b.move(move(r.proof[0].reply));const next=b.fen();b.undo();
  b._incPositionCount(next);b._incPositionCount(next);
  assert.equal(attempt(b,options).proof,null);assert.throws(()=>verify(b,r.proof,3));
  assert.equal(b._getPositionCount(next),2);
});
test('the prefix must end with an actual missed immediate mate',()=>{
  const line=['f2f3','e7e5','g2g4'];
  assert.equal(position(Chess,[...line,'d7d5']).turn(),'w');
  assert.throws(()=>position(Chess,[...line,'d8h4']));
  assert.throws(()=>position(Chess,['e2e4']));
});
test('shared occurrences are counted once and prior proofs and vetoes stay excluded',()=>{
  const g={type:'split',events:[{missed:true,depth:0,playedMate:4}],
    switches:{moves:{combined:{chrono:1}},peers:{combined:{chrono:1}}}};
  const rows=[{games:[g],sample:'cal',band:'lower'}],d=[{yBand:1,sample:'cal',incidents:[{missed:'mate',ply:2,decision:1}]}];
  const proof=[{i:0,ply:2,depth:0,complete:2}];
  const jobs=select(rows,d,proof);assert.equal(jobs.length,1);assert.equal(jobs[0].methods.length,2);
  g.events[0].immediate=true;assert.equal(select(rows,d,proof).length,0);
  g.events[0].immediate=false;proof[0].depth=1;assert.equal(select(rows,d,proof).length,0);
});
test('a single unresolved event keeps its game unresolved',()=>{
  const x={i:1,longest:4,passes:[{checks:false,trials:25}],branches:9,complete:3};
  const y={...x,longest:0,branches:0};
  const t=tally([x,y,{...y,i:2,complete:5}]);
  assert.equal(t.every,0);assert.equal(t.any,1);assert.equal(t.limited,1);assert.equal(t.exhausted,1);
});
