import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {classify,category,certificates,worst} from './mates.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';

test('recognize stalemate, preserve the board and reject a delivered mate',()=>{
  const b=new Chess('7k/5K2/6Q1/8/8/8/8/8 w - - 0 1'),before=b.fen();
  const move=s=>b._moves().find(m=>uci(m)===s);
  assert.equal(classify(b,move('g6f5')),'stalemate');
  assert.equal(b.fen(),before);
  assert.throws(()=>classify(b,move('g6g7')));
  assert.equal(b.fen(),before);
});
test('tactical certificates on an authored missed mate',()=>{
  const g={moves:['f2f3','e7e5','g2g4','b8c6'],decisionCounts:{w:2,b:2}};
  const events=audit(Chess,g.moves,'b').events;
  assert.deepEqual(certificates(Chess,g,indices(Chess,g).b,events),[{index:1,fact:'other'}]);
});
test('agreement, thresholds and most serious miss counted once per game',()=>{
  assert.equal(category('forced',.5,.1),'forced');
  assert.equal(category('other',.5,.1),'lostChance');
  assert.equal(category('other',.9,.95),'winning');
  assert.equal(category('other',.5,.9),'uncertain');
  assert.equal(worst([]),'none');
  assert.equal(worst(['forced','stalemate','winning']),'stalemate');
});
test('all replies still allow a mate, or the opponent can mate immediately',()=>{
  for(const [fen,u,kind] of [
    ['7k/5K2/6Q1/8/8/8/8/8 w - - 0 1','g6g5','forced'],
    ['6k1/5ppp/8/8/1p6/1r6/5PPP/R5K1 w - - 0 1','a1a2','countermate']
  ]){
    const b=new Chess(fen);
    assert.equal(classify(b,b._moves().find(m=>uci(m)===u)),kind);
    assert.equal(b.fen(),fen);
  }
});
