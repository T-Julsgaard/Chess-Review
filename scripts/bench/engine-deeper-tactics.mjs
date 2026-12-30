import assert from 'node:assert/strict';
import {Chess} from '../../lib/chess.js';
import {Engine, engineConfig} from '../../tools/calibration/engine.mjs';
import {once} from 'node:events';

function prove(fen) {
  const b = new Chess(fen);
  const attacker = b.turn();
  assert(!b.isAttacked(attacker === 'w' ? 'h8' : 'h1',attacker));
  let visits = 0;
  function win(plies){
    visits++;
    if (plies === 0) return b.isCheckmate();
    // Internal legal moves avoid formatting SAN on every node. The solver
    // uses only kings and a queen, so no castling, promotions or ep state.
    const moves = b._moves();
    if (!moves.length) return b.turn() !== attacker && b.isCheck();
    const attack = b.turn() === attacker;
    for (const move of moves) {
      if (move.captured) {
        // Capturing the lone queen leaves bare kings and ends the proof.
        assert(!attack && move.captured === 'q');
        return false;
      }
      b._makeMove(move);
      const result = win(plies-1);
      b._undoMove();
      if (attack === result) return result;
    }
    return !attack;
  }
  const scores = b.moves({verbose:true}).map(m => {
    b.move(m);
    const depth = [1,2,3].find(n => win(2*n-2));
    b.undo();
    return {move:m.lan, san:m.san, depth};
  });
  const answers = scores.filter(m=>m.depth);
  assert(answers.length && answers.every(m => m.depth === 3 && !/[+#x]/.test(m.san)));
  assert.equal(b.fen(), fen);
  return {fen,visits,answers,legal:scores.map(m=>m.move)};
}

const boards = [
  '7k/8/4K3/8/8/3Q4/8/8 w - - 0 1',
  '8/8/3q4/8/8/4k3/8/7K b - - 0 1',
  '7k/8/3K4/8/8/6Q1/8/8 w - - 0 1',
  '8/8/6q1/8/8/3k4/8/7K b - - 0 1'
].map(prove);
for (let i=0; i<boards.length; i+=2) {
  const flipped = boards[i].answers.map(m=>m.move.replace(/[1-8]/g,n=>String(9-Number(n))));
  assert.deepEqual(flipped.sort(), boards[i+1].answers.map(m=>m.move).sort());
}

async function score(engine, board, budget, move) {
  engine.send('ucinewgame');
  engine.send('setoption name Clear Hash');
  engine.send('isready');
  await engine.until(l=>l==='readyok',10000);
  engine.send('position fen '+board.fen);
  engine.send('go '+budget.kind+' '+budget.value+(move?' searchmoves '+move:''));
  const lines = await engine.until(l=>l.startsWith('bestmove '),10000);
  const best = lines.at(-1).split(' ')[1];
  assert(board.legal.includes(best));
  if (move) assert.equal(best, move);
  const info = lines.filter(l=>/^info .* score /.test(l) && !/\b(lowerbound|upperbound)\b/.test(l) && l.includes(' pv ')).at(-1);
  assert(info, 'Missing exact score');
  if (info.split(' pv ')[1].split(' ')[0] !== best) {
    assert(!move, 'Restricted PV differs');
    return {...await score(engine,board,budget,best), recovery:true};
  }
  const [,type,value] = info.match(/ score (mate|cp) (-?\d+)/);
  const wdl = info.match(/ wdl (\d+) (\d+) (\d+)/)?.slice(1).map(Number);
  assert(wdl && wdl.reduce((s,n)=>s+n,0)===1000);
  return {best, score:{[type]:Number(value)}, fastest:board.answers.some(m=>m.move===best),
    mateDistance:type==='mate' && Number(value)===3};
}

async function measure(file, budget, hash) {
  const cfg = await engineConfig(file,budget);
  cfg.options.Hash = hash;
  const rows = [];
  for (const board of boards) {
    const engine = new Engine(file);
    const exit = once(engine.child,'exit');
    let timedOut = false;
    const timer = setTimeout(()=>{ timedOut = true; engine.close(); },10000);
    try {
      await engine.init(cfg);
      rows.push(await score(engine,board,budget));
    } catch (e) {
      rows.push({error:timedOut?'timeout':e.message});
    } finally {
      clearTimeout(timer);
      engine.close();
      await exit;
    }
  }
  return {build:cfg.majorVersion, budget, hash, rows};
}
console.log(JSON.stringify(boards.map(({fen,visits,answers})=>({fen,visits,answers}))));
if (!process.argv.includes('--prove-only')) {
  const results = [
    await measure('engine/stockfish-nnue.js',{kind:'depth',value:16},16),
    await measure('engine/stockfish-19-lite-single.js',{kind:'nodes',value:20000},32)
  ];
  console.log(JSON.stringify(results));
  // Engine quality is the measurement. Protocol errors always fail the run.
  const strict = process.argv.includes('--require-fastest');
  if (results.some(r=>r.rows.some(row=>row.error || (strict && !row.fastest)))) process.exitCode = 1;
}
