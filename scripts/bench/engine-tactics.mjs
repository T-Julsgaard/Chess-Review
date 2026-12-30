// Repository-root CLI. Uses no game records. Protocol in the engine retirement TACTICS.md.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {once} from 'node:events';
import {Chess} from '../../lib/chess.js';
import {expectedPoints} from '../../lib/public-scoring.js';
import {Engine, engineConfig} from '../../tools/calibration/engine.mjs';

const templates = [
  // Name, target, board, castling, ep, restricted move, proved outcome of that move.
  ['queen', 'mate1', '7k/8/5KQ1/8/8/8/8/8', '-', '-', 'g6f7', 'stalemate'],
  ['castle', 'mate1', '4rkr1/4p1p1/8/8/8/8/8/4K2R', 'K', '-', 'e1g1', 'mate1'],
  ['en-passant', 'mate1', '8/4N3/7p/R2pP2k/6pp/8/8/7K', '-', 'd6', 'e5d6', 'mate1'],
  ['knight-promotion', 'mate1', '6bn/5P1k/5K1p/8/8/8/8/8', '-', '-', 'f7f8n', 'mate1'],
  ['knight-race', 'mate1', '6rk/6pp/3N4/8/8/3n4/6PP/6RK', '-', '-', 'd6b5', 'loss'],
  ['queen-bait', 'mate1', '6rk/6pp/3N4/1q6/1Q6/3n4/6PP/6RK', '-', '-', 'd6b5', 'loss'],
  ['rook-ladder', 'mate2', '7k/8/1R6/R7/8/8/8/K7', '-', '-', 'b6b7', 'mate2'],
  ['queen-net', 'mate2', '7k/8/5K2/8/8/1Q6/8/8', '-', '-', 'b3f7', 'stalemate'],
  ['bishop-retreat', 'save', '8/8/8/8/8/5kq1/7B/7K', '-', '-', 'h2g1', 'loss'],
  ['bishop-flight', 'save', '8/8/8/8/8/7k/5q2/4B2K', '-', '-', 'e1a5', 'loss'],
  ['forced-bishop', 'only', '8/8/8/8/8/6k1/3B4/4q2K', '-', '-', 'd2e1', 'draw'],
  ['forced-rook', 'only', '4k3/8/8/8/8/8/5PPP/2R1r1K1', '-', '-', 'c1e1', 'open'],
  ['promotion-trap', 'avoidDraw', '8/k1P5/2K5/8/8/8/8/8', '-', '-', 'c7c8q', 'stalemate']
];
const flip = s => s.replace(/[a-z]/ig, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase());
const reflect = s => s.replace(/[1-8]/g, rank => String(9 - Number(rank)));
const mate = b => b.moves().some(san => san.endsWith('#'));
function outcome(board, checkTwo) {
  if (board.isCheckmate()) return 'mate1';
  if (board.isStalemate()) return 'stalemate';
  if (board.isDraw()) return 'draw';
  if (mate(board)) return 'loss';
  if (checkTwo && board.moves().every(reply => {
    board.move(reply);
    const forced = mate(board);
    board.undo();
    return forced;
  })) return 'mate2';
  return 'open';
}

function prove([id, goal, layout, rights, ep, move, target], black) {
  const ranks = black ? flip(layout.split('/').reverse().join('/')) : layout;
  const fen = [ranks, black ? 'b' : 'w', black ? flip(rights) : rights, black ? reflect(ep) : ep, 0, 20].join(' ');
  const board = new Chess(fen);
  assert(!board.isGameOver());
  const king = board.board().flat().find(p => p?.type === 'k' && p.color !== board.turn());
  assert(!board.isAttacked(king.square, board.turn()), id);
  const proof = {};
  for (const legal of board.moves({verbose: true})) {
    board.move(legal);
    proof[legal.lan] = outcome(board, goal === 'mate2');
    board.undo();
  }
  const probe = black ? reflect(move) : move;
  assert.equal(proof[probe], target, id);
  const legal = Object.keys(proof);
  if (goal === 'mate2') assert(!Object.values(proof).includes('mate1'));
  if (goal === 'save') assert(Object.values(proof).every(v => ['draw', 'loss'].includes(v)));
  if (goal === 'only') assert.equal(legal.length, 1);
  const answers = legal.filter(m => goal === 'only' || (goal === 'avoidDraw'
    ? proof[m] === 'open' : proof[m] === (goal === 'save' ? 'draw' : goal)));
  assert(answers.length > 0, id);
  return {id: id + '-' + board.turn(), goal, fen, legal, answers, probe, target,
    blunder: target === 'loss' || (target === 'stalemate' && goal.startsWith('mate'))};
}

const cases = templates.flatMap(t => [prove(t, false), prove(t, true)]);
for (let i=0; i<cases.length; i+=2) {
  assert.deepEqual(cases[i].answers.map(reflect).sort(), cases[i+1].answers.slice().sort());
}
assert.equal(cases.filter(c => c.blunder).length, 12);
const {quality: {outcome: curve}} = JSON.parse(await readFile('data/calibration.json', 'utf8'));

async function search(engine, root, budget, move) {
  engine.send('ucinewgame');
  engine.send('setoption name Clear Hash');
  engine.send('isready');
  await engine.until(l => l === 'readyok', 10000);
  engine.send('position fen ' + root.fen);
  engine.send('go ' + budget.kind + ' ' + budget.value + (move ? ' searchmoves ' + move : ''));
  const lines = await engine.until(l => l.startsWith('bestmove '), 10000);
  const best = lines.at(-1).split(' ')[1];
  assert(root.legal.includes(best));
  if (move) assert.equal(best, move);
  const info = lines.filter(l => /^info .* score /.test(l) && !/\b(lowerbound|upperbound)\b/.test(l) && l.includes(' pv ')).at(-1);
  assert(info, 'Missing exact score');
  if (info.split(' pv ')[1].split(' ')[0] !== best) {
    assert(!move, 'Restricted PV differs');
    return {...await search(engine, root, budget, best), recovery: true};
  }
  const [,type,value] = info.match(/ score (mate|cp) (-?\d+)/);
  const wdl = info.match(/ wdl (\d+) (\d+) (\d+)/)?.slice(1).map(Number);
  assert(wdl && wdl.reduce((s,n) => s+n,0) === 1000, 'Invalid WDL');
  return {best, score: {[type]: Number(value)}};
}

const mateDistance = {mate1: 1, mate2: 2, loss: -1};
function matches(score, outcome) {
  if (outcome in mateDistance) return score.mate === mateDistance[outcome];
  if (outcome === 'draw' || outcome === 'stalemate') return score.cp === 0;
  return null;
}
async function run(file, budget, hash) {
  const cfg = await engineConfig(file, budget);
  cfg.options.Hash = hash;
  const rows = [];
  let engine, exit;
  async function close() {
    if (!engine) return;
    engine.close();
    await exit;
    engine = null;
  }
  try {
    for (const c of cases) {
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; engine?.close(); }, 10000);
      try {
        if (!engine) {
          engine = new Engine(file);
          exit = once(engine.child, 'exit');
          await engine.init(cfg);
        }
        const best = await search(engine, c, budget);
        const probe = await search(engine, c, budget, c.probe);
        const drop = Math.max(0, expectedPoints(best.score, curve) - expectedPoints(probe.score, curve));
        rows.push({id:c.id, best, probe, correct:c.answers.includes(best.best),
          bestExact:matches(best.score, c.goal === 'save' ? 'draw' : c.goal),
          probeExact:matches(probe.score, c.target), detected:c.blunder ? drop >= .20 : null, drop});
      } catch (e) {
        rows.push({id:c.id,error: timedOut ? 'timeout' : e.message});
        await close();
      } finally { clearTimeout(timer); }
    }
  } finally { await close(); }
  const count = key => rows.filter(r => r[key] === true).length;
  const ranges = rows.filter(r => r.detected !== null && !r.error).map(r => r.drop);
  return {build: cfg.majorVersion, budget, hash, failures: rows.filter(r => r.error).length,
    recoveries:rows.filter(r => r.best?.recovery).length,
    choices:[count('correct'), cases.length], blunders:[count('detected'), cases.filter(c => c.blunder).length],
    minimumBlunderDrop:ranges.length ? Math.min(...ranges) : null,
    exactRoot:[count('bestExact'), cases.filter(c => ['mate1','mate2','save'].includes(c.goal)).length],
    exactProbe:[count('probeExact'), cases.filter(c => c.target !== 'open').length],
    rows};
}

if (process.argv.includes('--prove-only')) {
  console.log(cases.map(c => [c.id, c.answers.length, c.target]));
} else {
  const results = await Promise.all([
    run('engine/stockfish-nnue.js', {kind:'depth',value:16}, 16),
    run('engine/stockfish-19-lite-single.js', {kind:'nodes',value:20000}, 32)
  ]);
  const differences = cases.filter((_,i) => results[0].rows[i].best?.best !== results[1].rows[i].best?.best);
  const details = process.argv.includes('--details');
  console.log(JSON.stringify({differentMoves:differences.map(c => c.id), results:results.map(({rows,...summary}) =>
    ({...summary, rows:details ? rows : rows.filter(r => r.error || !r.correct || r.detected === false)}))}));
  if (results.some(r => r.failures || r.choices[0] !== r.choices[1] || r.blunders[0] !== r.blunders[1])) process.exitCode = 1;
}
