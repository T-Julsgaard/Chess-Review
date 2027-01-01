import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {advance,response,analyze} from './attacks.mjs';
import {bounded,link} from './metrics.mjs';

const square=i=>'abcdefgh'[i%16]+(8-(i>>4));
function inspect(fen,played,reply){
  const b=new Chess(fen);
  const move=s=>b._moves().find(m=>square(m.from)+square(m.to)+(m.promotion||'')===s);
  const threat=advance(b,move(played),true),saved=b.fen();
  const legal=b._moves(),m=legal.find(v=>square(v.from)+square(v.to)+(v.promotion||'')===reply);
  const event=response(b,threat,legal,m);
  assert.equal(b.fen(),saved);
  return event;
}
test('first legal capture by newly advanced pawn, response by moving or ignoring the knight',()=>{
  const prefix=['e2e4','d7d5','b1c3','d5d4'];
  const ignored=analyze(Chess,[...prefix,'h2h3'],true);
  assert.deepEqual(ignored.w,{decisions:3,opportunities:1,open:1,unresolved:1});
  assert.equal(analyze(Chess,[...prefix,'c3e2'],true).w.open,0);
  assert.equal(analyze(Chess,[...prefix,'h2h3','d4c3'],true).w.unresolved,1);
  assert.throws(()=>analyze(Chess,['a1a7'],true));
});
test('a pinned geometric attacker has no legal recapture',()=>{
  const event=inspect('4k3/4p3/8/8/3N4/8/P7/K3R3 b - - 0 1','e7e5','a2a3');
  assert.deepEqual(event,{open:false,unresolved:false});
});
test('a full pawn of captured material matters and a mate in one after capture excludes the event',()=>{
  const fen='7k/4p3/8/8/3N4/1p6/P7/K7 b - - 0 1';
  assert.deepEqual(inspect(fen,'e7e5','a2b3'),{open:true,unresolved:false});
  assert.deepEqual(inspect('7k/4pQ2/6K1/8/3N4/8/P7/8 b - - 0 1','e7e5','a2a3'),
    {open:true,unresolved:false});
});
test('two targets count once and a continuing attack does not count again',()=>{
  assert.deepEqual(inspect('7k/4p3/8/8/3N1B2/8/P7/K7 b - - 0 1','e7e5','d4b5'),
    {open:true,unresolved:true});
  assert.equal(inspect('k7/3r4/8/8/3Q4/8/P7/K7 b - - 0 1','d7d6','a2a3'),null);
});
test('opposite color, removing the attacker, and promotion exclusions',()=>{
  assert.deepEqual(inspect('k7/p7/8/3n4/8/8/4P3/7K w - - 0 1','e2e4','a7a6'),{open:true,unresolved:true});
  assert.deepEqual(inspect('7k/4p3/8/3P4/3N4/8/P7/K7 b - - 0 1','e7e5','d5e6'),
    {open:false,unresolved:false});
  assert.equal(inspect('7k/8/8/8/8/3Q4/4p3/K7 b - - 0 1','e2e1n','a1a2'),null);
});
test('one additional coordinate can free a blocked row, controls remain separate',()=>{
  const t=n=>({decisions:10,opportunities:2,open:2,unresolved:n});
  const data=(y,n)=>link({start:800,y,S:1000,B:[800,900,875]},
    Array(3).fill({self:t(n),other:t(0)}));
  const [a,b]=bounded([data(800,1),data(1000,0)]);
  assert(a.withScore&&b.withScore);
  assert.deepEqual(a.blocking,{own:false,exposure:true,opponent:true});
  assert(b.blocking.own);
  assert.throws(()=>data(900,4));
});
