// Same start, same king reply, same terminal FEN. No game records or model input.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Chess} from '../../lib/chess.js';
import {engineExpectedPoints,ratingGameQuality} from '../../lib/public-scoring.js';
import {Engine,engineConfig} from '../../tools/calibration/engine.mjs';
import {exercises} from './engine-opportunity-compose.mjs';

// Standalone descriptive candidate. Inputs are a starting diagram and one
// played move only. No engine score, future continuation or expected label.
function describe(fen,played) {
  const b = new Chess(fen);
  const immediate = b.moves().some(san=>san.endsWith('#'));
  b.move(played);
  if (b.isCheckmate()) return {immediate,fact:'checkmate'};
  const replies = b.moves({verbose:true});
  const draws = replies.filter(r=>r.captured && new Chess(r.after).isInsufficientMaterial());
  if (draws.length) return {immediate,fact:'material-draw',replies:draws.map(r=>r.lan)};
  // A positive claim needs a mating move after every reply. No inference
  // from a lack of proof. Histories and draw rules beyond these diagrams
  // would need their own handling before any use with longer real games.
  if (replies.length && replies.every(r=>new Chess(r.after).moves().some(san=>san.endsWith('#'))))
    return {immediate,fact:'forced-finish'};
  return {immediate,fact:'unknown'};
}

function replay(row,line) {
  const b = new Chess(row.fen);
  let choices = 0;
  for (const move of line) {
    assert(!b.isGameOver());
    if (b.turn()==='w' && b.moves().length>1) choices++;
    b.move(move);
  }
  assert(b.isCheckmate());
  assert.equal(choices,2);
  return b.fen();
}

function verify(row) {
  const {fen,safe,exposed,immediate,draw} = row;
  assert.notEqual(safe[0],exposed[0]);
  assert.equal(safe[1],exposed[1]);
  assert.equal(replay(row,safe),replay(row,exposed));
  const b = new Chess(fen);
  assert(!b.isCheck() && !b.isGameOver());
  assert.deepEqual(b.moves({verbose:true}).filter(m=>m.san.endsWith('#')).map(m=>m.lan).sort(),immediate.slice().sort());
  for (const move of immediate) assert.deepEqual(describe(fen,move),{immediate:true,fact:'checkmate'});
  for (const branch of [safe,exposed]) {
    const active = branch===exposed;
    b.move(branch[0]);
    const replies = b.moves({verbose:true});
    assert(replies.length>0);
    // The same square can be empty in the safe line. Test the capture itself.
    assert.equal(replies.some(r=>r.lan===draw && r.captured==='q'),active);
    for (const reply of replies) {
      b.move(reply);
      if (reply.captured) {
        assert(active && reply.lan===draw && reply.captured==='q' && b.isInsufficientMaterial());
      } else {
        const finish = b.moves({verbose:true}).find(m=>m.san.endsWith('#'));
        assert(finish);
        b.move(finish);
        assert(b.isCheckmate());
        b.undo();
      }
      b.undo();
    }
    b.undo();
    const expected = active?{fact:'material-draw',replies:[draw]}:{fact:'forced-finish'};
    assert.deepEqual(describe(fen,branch[0]),{immediate:!!immediate.length,...expected});
  }
  assert.equal(b.fen(),fen);
}

const rows = exercises();
assert.equal(new Set(rows.map(r=>r.fen)).size,104);
assert.equal(rows.length,104);
for (const row of rows) verify(row);
assert.deepEqual(describe(new Chess().fen(),'a2a3'),{immediate:false,fact:'unknown'});
// Follow-up controls are outside the 104-root paired measurement. Avoid
// vacuous "forced" claims on stalemate and one cooperative reply.
const stalemate = 'k7/2Q5/2K5/8/8/8/8/8 w - - 0 1';
const stuck = new Chess(stalemate);
stuck.move('c7b6');
assert(stuck.isStalemate());
assert.deepEqual(describe(stalemate,'c7b6'),{immediate:true,fact:'unknown'});
const example = '8/8/8/8/8/K7/4Q3/1k6 w - - 0 1';
for (const [reply,mate] of [['b1c1',false],['b1a1',true]]) {
  const b = new Chess(example);
  b.move('e2d3');
  b.move(reply);
  assert.equal(b.moves().some(san=>san.endsWith('#')),mate);
}
assert.deepEqual(describe(example,'e2d3'),{immediate:true,fact:'unknown'});
const mirror = '1K6/4q3/k7/8/8/8/8/8 b - - 0 1';
assert.deepEqual(describe(mirror,'e7c5'),{immediate:true,fact:'forced-finish'});
assert.deepEqual(describe(mirror,'e7c7'),{immediate:true,fact:'material-draw',replies:['b8c7']});
assert.deepEqual(describe(mirror,'e7d8'),{immediate:true,fact:'checkmate'});
const groups = [0,1,2].map(n=>rows.filter(r=>r.immediate.length===n).length);
assert.deepEqual(groups,[58,42,4]);
console.log(JSON.stringify({proofs:rows.length,groups,example:rows.find(r=>r.immediate.length===2)}));
if (process.argv.includes('--fixtures')) console.log(JSON.stringify(rows));

async function measure(file,budget,hash) {
  const config = await engineConfig(file,budget);
  config.options.Hash = hash;
  const engine = new Engine(file);
  const exit = once(engine.child,'exit');
  let searches = 0, recoveries = 0;
  async function search(fen,history,move) {
    searches++;
    engine.send('ucinewgame');
    engine.send('setoption name Clear Hash');
    engine.send('isready');
    await engine.until(l=>l==='readyok',10000);
    engine.send('position fen '+fen+(history.length?' moves '+history.join(' '):''));
    engine.send('go '+budget.kind+' '+budget.value+(move?' searchmoves '+move:''));
    const lines = await engine.until(l=>l.startsWith('bestmove '),10000);
    const choice = lines.at(-1).split(' ')[1];
    if (move) assert.equal(choice,move);
    const info = lines.filter(l=>/^info .* score /.test(l) && !/\b(lowerbound|upperbound)\b/.test(l) && l.includes(' pv ')).at(-1);
    assert(info,'Missing exact score');
    if (info.split(' pv ')[1].split(' ')[0]!==choice) {
      assert(!move,'Restricted PV differs');
      recoveries++;
      return search(fen,history,choice);
    }
    const [,type,value] = info.match(/ score (mate|cp) (-?\d+)/);
    const wdl = info.match(/ wdl (\d+) (\d+) (\d+)/)?.slice(1).map(Number);
    assert(wdl && wdl.reduce((s,n)=>s+n,0)===1000);
    const score = {[type]:Number(value),wdl};
    return {choice,score,ep:engineExpectedPoints(score)};
  }
  async function decision(fen,history,moves) {
    const b = new Chess(fen);
    for (const move of history) b.move(move);
    const legal = b.moves({verbose:true}).map(m=>m.lan);
    const best = await search(fen,history);
    assert(legal.includes(best.choice));
    const choices = [];
    for (const move of moves) {
      assert(legal.includes(move));
      const played = move===best.choice ? best : await search(fen,history,move);
      choices.push({...played,loss:Math.max(0,best.ep-played.ep),eligible:true});
    }
    return {best,choices};
  }

  const details = [];
  try {
    await engine.init(config);
    for (const {fen,safe,exposed,immediate} of rows) {
      const first = await decision(fen,[],[safe[0],exposed[0],...immediate]);
      const [delay,risk,...instant] = first.choices;
      const finish = async line=>(await decision(fen,line.slice(0,2),[line[2]])).choices[0];
      const safeMate = await finish(safe), riskMate = await finish(exposed);
      const safeQuality = ratingGameQuality([delay,safeMate]);
      const riskQuality = ratingGameQuality([risk,riskMate]);
      details.push({fen,best:first.best,delay,risk,instant,safeMate,riskMate,safeQuality,riskQuality});
    }
  } finally {engine.close();await exit;}

  const count = test=>details.filter(test).length;
  const now = test=>count(r=>r.instant.length && test(r));
  const outcomes = r=>r.risk.loss;
  const range = values=>[Math.min(...values),Math.max(...values)];
  return {
    version:config.majorVersion,budget,hash,searches,recoveries,roots:details.length,
    safeTiedRoot:count(r=>r.delay.loss===0),
    riskLossRange:range(details.map(outcomes)),
    rootSafeHigher:count(r=>r.delay.loss<r.risk.loss),
    rootTies:count(r=>r.delay.loss===r.risk.loss),
    lineSafeHigher:count(r=>r.safeQuality>r.riskQuality),
    lineTies:count(r=>r.safeQuality===r.riskQuality),
    safeQualityRange:range(details.map(r=>r.safeQuality)),
    riskQualityRange:range(details.map(r=>r.riskQuality)),
    bothFinalMovesFullCredit:count(r=>!r.safeMate.loss && !r.riskMate.loss),
    mateAvailable:now(()=>true),
    exactMateOneAtRoot:now(r=>r.best.score.mate===1),
    safeScoresMateTwo:now(r=>r.delay.score.mate===2),
    allImmediateEqualToSafe:now(r=>r.instant.every(m=>m.loss===r.delay.loss)),
    perfectWdlOnBoth:now(r=>[...r.instant,r.delay].every(m=>m.score.wdl[0]===1000)),
    safeNotTop:now(r=>r.best.choice!==r.delay.choice),
    equalImmediate:count(r=>r.instant.length>1 && r.instant.every(m=>m.loss===0)),
    ...(process.argv.includes('--detail')?{details}:{})
  };
}
if (!process.argv.includes('--prove-only')) {
  const jobs = [measure('engine/stockfish-19-lite-single.js',{kind:'nodes',value:20000},32)];
  if (process.argv.includes('--both')) jobs.push(measure('engine/stockfish-nnue.js',{kind:'depth',value:16},16));
  for (const result of await Promise.all(jobs)) console.log(JSON.stringify(result));
}
