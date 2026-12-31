// Artificial diagrams, continuations and loss values. No engine or game files.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {mistakes} from './mistakes.mjs';

function exercise(fen,text,color='w',loss=.25) {
  class Setup extends Chess { constructor(){super(fen);} }
  const b=new Setup(),line=text?text.split(' '):[],moves=[];
  for(const [i,move] of line.entries()) {
    const legalChoices=b.moves().length;
    if(b.turn()===color && legalChoices>1) moves.push({
      ply:i+1,eligible:true,legalChoices,top:!loss,bestExpected:.5,loss
    });
    b.move(move);
  }
  const score=()=>mistakes(Setup,line,color,moves);
  const x=score();
  assert.equal(Object.keys(x).length,17);
  assert(Object.values(x).every(Number.isFinite));
  return {x,score,line,moves};
}

test('repeated queen exposures and overlapping opportunities counted once',()=>{
  const fen='3r2k1/8/8/8/8/8/8/3Q2K1 w - - 0 1';
  const {x}=exercise(fen,'d1d2 g8h8 d2d3');
  assert.equal(x.tactic_loose,2/7);
  assert.equal(x.tactic_major,2/7);
  assert.equal(x.tactic_repeat,1/7);
  assert.equal(x.tactic_other,0);
  assert.equal(x.tactic_missed,2/5);
  assert.equal(x.tactic_adverse,2/7);
  assert.equal(x.tactic_loss,.5/7);
  for(const loss of [0,.02,.0995]) {
    const {x}=exercise(fen,'d1d2','w',loss);
    assert(x.tactic_offer>0 && !x.tactic_missed && !x.tactic_loose && !x.tactic_adverse);
  }
  assert(exercise(fen,'d1d2','w',.1).x.tactic_loose>0);
  const ignored=exercise(fen,'g1h1').x;
  assert(ignored.tactic_loose && ignored.tactic_other);
});

test('a pinned defender cannot recapture, an unpinned defender can',()=>{
  const pinned=exercise('2r1k3/4n3/8/8/8/8/8/2Q1R1K1 w - - 0 1','c1c8','w',0).x;
  const defended=exercise('2r1k3/4n3/8/8/8/8/8/2Q3K1 w - - 0 1','c1c8','w',0).x;
  assert(pinned.tactic_taken>0 && !defended.tactic_taken);
});

test('recaptures require an actual prior capture, with that material credited',()=>{
  const fen='3r2k1/8/8/3b4/8/8/8/3R2K1 w - - 0 1';
  const take=exercise(fen,'d1d5 d8d5','b',0).x;
  assert(take.tactic_recap && take.tactic_retaken && !take.tactic_skipped && !take.tactic_taken);
  const skip=exercise(fen,'d1d5 g8h8','b').x;
  assert(skip.tactic_skipped && !skip.tactic_retaken && skip.tactic_pressureLoss);
  const quiet=exercise('3r2k1/8/8/8/8/8/8/3R2K1 w - - 0 1','d1d5 d8d5','b',0).x;
  assert(!quiet.tactic_recap && quiet.tactic_taken);
});

test('missed and avoidably allowed mate are separate',()=>{
  assert(exercise('k7/3R4/1K6/8/8/8/8/8 w - - 0 1','d7e7').x.tactic_mateMiss);
  assert(!exercise('k7/3R4/1K6/8/8/8/8/8 w - - 0 1','d7e7','w',0).x.tactic_mateMiss);
  assert(exercise('1k6/R7/2K5/1n6/8/8/8/8 b - - 0 1','b8c8','b').x.tactic_mateAllow);
});

test('unavoidable threats do not suffice, even with synthetic positive loss',()=>{
  const allMate=exercise('k7/3R4/1K6/8/8/8/8/7n b - - 0 1','a8b8','b').x;
  assert.equal(allMate.tactic_mateAllow,0);
  const poisoned=exercise('k7/3R4/1K6/8/8/8/5B2/7n b - - 0 1','a8b8','b').x;
  assert(!poisoned.tactic_offer && !poisoned.tactic_missed && !poisoned.tactic_adverse);
  const noEscape=exercise('r3k2r/8/8/8/8/8/8/K6R w - - 0 1','a1b1').x;
  assert(noEscape.tactic_checkLoss && !noEscape.tactic_loose);
  const forced=exercise('k7/R1K5/8/8/8/8/8/8 b - - 0 1','a8a7','b').x;
  assert(Object.values(forced).every(x=>x===0));
});

test('a poisoned queen is neither a viable material opportunity nor a loose piece',()=>{
  const fen='k3r3/3R4/1K6/8/8/8/7Q/8 w - - 0 1';
  const b=new Chess(fen);
  for (const u of ['h2e2','e8e2','d7d8']) b.move(u);
  assert(b.isCheckmate());
  const white=exercise(fen,'h2e2').x;
  assert(!white.tactic_loose && !white.tactic_major && white.tactic_mateMiss);
  const black=exercise(fen,'h2e2 e8e2','b').x;
  assert(!black.tactic_offer && !black.tactic_taken && black.tactic_mateAllow);
});

test('poisoning an otherwise hanging queen is a valid alternative defense',()=>{
  const fen='k3r3/3R4/8/K7/8/1n6/4Q3/8 w - - 0 1';
  const b=new Chess(fen);
  assert(b.isCheck());
  // Every legal evasion permits the same rook capture. Only two punish it.
  const punish=[];
  for (const m of b.moves({verbose:true})) {
    b.move(m);
    b.move('e8e2');
    if(b.moves().includes('Rd8#')) punish.push(m.lan);
    b.undo();
    b.undo();
  }
  assert.deepEqual(punish.sort(),['a5a6','a5b6']);
  const exposed=exercise(fen,'a5a4').x;
  assert(exposed.tactic_loose && exposed.tactic_major && exposed.tactic_other);
  assert(!exercise(fen,'a5b6').x.tactic_loose);
});

test('ordinary castling, en passant and promotion remain aligned',()=>{
  const castle=exercise('4k3/8/8/8/8/8/8/4K2R w K - 0 1','e1g1','w',0).x;
  assert(!castle.tactic_offer && !castle.tactic_recap);
  const ep=exercise(undefined,'e2e4 a7a6 e4e5 d7d5 e5d6','w',0).x;
  assert(!ep.tactic_taken && !ep.tactic_recap);
  const promo=exercise('k6r/6P1/8/8/8/8/8/K7 w - - 0 1','g7h8q','w',0).x;
  assert(promo.tactic_taken && !promo.tactic_missed);
});

test('misaligned, invalid or surplus observations fail closed',()=>{
  const fen='3r2k1/8/8/8/8/8/8/3Q2K1 w - - 0 1';
  for (const change of [{ply:2},{legalChoices:1},{loss:NaN},{top:true},{eligible:false}]) {
    const {moves,score}=exercise(fen,'d1d2');
    Object.assign(moves[0],change);
    assert.throws(score);
  }
  const {line,moves,score}=exercise(fen,'d1d2');
  moves.push(moves[0]);
  assert.throws(score);
  line[0]='d1d9';
  assert.throws(score);
});

test('synthetic timing probe with independently generated legal histories',()=>{
  let seed=321;
  const pick=a=>a[(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%a.length];
  const files='abcdefgh',sq=n=>files[n%16]+(8-(n>>4));
  const fixtures=[];
  for (let j=0;j<20;j++) {
    const b=new Chess(),line=[],moves=[],color=j%2?'w':'b';
    for (let i=0;i<70;i++) {
      const legal=b._moves();
      if (!legal.length || b.isInsufficientMaterial()) break;
      const captures=legal.filter(m=>m.captured);
      const m=pick((i%3===0 && captures.length)?captures:legal);
      line.push(sq(m.from)+sq(m.to)+(m.promotion||''));
      if (b.turn()===color && legal.length>1) moves.push({
        ply:i+1,eligible:true,legalChoices:legal.length,top:false,bestExpected:.5,
        loss:moves.length%5===0 ? .12 : .025
      });
      b._makeMove(m);
    }
    fixtures.push([line,color,moves]);
  }
  const bench=()=>fixtures.forEach(args=>mistakes(Chess,...args));
  bench();
  const times=[];
  for (let i=0;i<3;i++) {
    const start=performance.now();
    bench();
    times.push((performance.now()-start)/fixtures.length);
  }
  const plies=fixtures.reduce((s,[line])=>s+line.length,0);
  console.log('Synthetic milliseconds per side-game, median of three batch means',
    times.sort((a,b)=>a-b)[1].toFixed(2),'for',fixtures.length,'lines and',plies,'plies');
});
