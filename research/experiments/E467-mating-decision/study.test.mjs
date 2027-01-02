import assert from 'node:assert/strict';
import test from 'node:test';
import {Chess} from '../../../lib/chess.js';
import {inspect} from '../E289-beginner-validation/tactics.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {verifyFinish,verifyGame} from './link.mjs';
import {classify,edit,relation} from './mate.mjs';

function finish(fen,played,change={}){
  const b=new Chess(fen),moves=b._moves(),m=moves.find(t=>uci(t)===played);
  assert(m);
  const event={...inspect(b,moves,m),realized:false,...change};
  return verifyFinish(b,moves,m,event);
}
const position='7k/5Q2/6K1/8/8/8/8/5r2 w - - 0 1';
test('the legal mating move can bypass a clean capture',()=>{
  assert.equal(finish(position,'f7g7'),1);
  assert.equal(finish('7k/5Q2/6K1/8/8/8/8/8 w - - 0 1','f7g7'),0);
  assert.throws(()=>finish(position,'f7f1'));
  assert.throws(()=>finish(position,'f7g7',{missed:false}));
});
test('legal full replay verifies original game facts and rejects tampering',()=>{
  const moves=['f2f3','e7e5','g2g4','d8h4'];
  const {events,...facts}=audit(Chess,moves,'b');
  assert.equal(facts.mate,1);
  assert.equal(verifyGame(Chess,moves,'b',facts),Number(events.at(-1).missed));
  assert.throws(()=>verifyGame(Chess,moves,'b',{...facts,mate:0}));
});
const game=(adverse,facts={})=>({tactics:{adverse,n:20,rate:adverse/20,realized:0,...facts}});
const run=(games,flags)=>classify({games,ids:pairIndices(games).all},flags);
test('a sole adverse mate can remove the qualifying gap while preserving the mate pair',()=>{
  const games=[game(1,{mate:1}),game(0,{missed:1}),game(0)];
  const r=run(games,[1,0,0]);
  assert.equal(r.transition,'exit');assert.equal(r.status,'tie');
  assert.equal(r.common,'opposite');assert.equal(r.earlier,false);
  assert.equal(games[0].tactics.adverse,1);assert.equal(r.mate[0],games[0]);
});
test('earlier material errors and denominators survive a mate edit',()=>{
  const a=game(3,{mate:1,realized:1});
  assert.deepEqual(edit(a,1).tactics,{...a.tactics,adverse:2,rate:.1});
  const r=run([a,game(0,{offered:1}),game(1)],[1,0,0]);
  assert(r.earlier);assert.equal(r.status,'opposite');
  assert.throws(()=>edit(game(1),1));
  assert.throws(()=>edit(game(1,{mate:1,realized:1}),1));
});
test('a correction can add an exceptional comparison instead of deleting one',()=>{
  const r=run([game(1,{mate:1}),game(2,{offered:1}),game(1)],[1,0,0]);
  assert(!r.was&&r.now);assert.equal(r.transition,'aligned');
  assert.equal(relation([0,2],[2,0]),'opposite');
  assert.equal(relation([0,1],[0,2]),'different');
});
