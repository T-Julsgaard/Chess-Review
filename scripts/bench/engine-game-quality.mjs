// Run from the repository root. See GAME-QUALITY.md for the synthetic protocol.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {Chess} from '../../lib/chess.js';
import {Engine} from '../../engine/uci.js';
import {Engine as Host, engineConfig} from '../../tools/calibration/engine.mjs';
import {analyseCalibratedPosition} from '../../lib/calibrated-search.js';
import {app, loadGame} from '../../tests/helpers/app.mjs';

const builds = {nnue: 'engine/stockfish-nnue.js', sf19lite: 'engine/stockfish-19-lite-single.js'};
const serious = label => ['mistake','blunder','miss'].includes(label);
const invert = s => s.replace(/[a-z]/ig, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase());
const reflect = move => move.replace(/[1-8]/g, rank => String(9 - Number(rank)));
const subjects = [
  ['offer', '5r1k/6pp/7N/q7/8/1Q6/1PPP4/2K5','b3g8'],
  ['extra-rooks', '5r1k/6pp/7N/8/8/1Q6/1PPP4/2KRR3','b3g8'],
  ['unprotected', '5r1k/6pp/8/q7/8/1Q6/1PPP4/2K5','b3g8'],
  ['queen-bait', '6rk/6pp/3N4/1q6/1Q6/3n4/6PP/6RK','d6b5'],
  ['draw-defense', '8/8/8/8/8/5kq1/7B/7K','h2g1'],
  ['stalemate', '7k/8/5KQ1/8/8/8/8/8','g6f7'],
  ['back-rank', 'r5k1/5ppp/8/1N6/8/2N5/5PPP/6K1','c3e4'],
  ['pawns', '8/5ppp/2k5/8/2K5/2P5/5PPP/8','f2f4'],
  // Follow-ups after the first eight, as described in GAME-QUALITY.md.
  ['offer-rook', 'r4r1k/6pp/7N/q7/8/1Q6/1PPP4/2K5','b3g8'],
  ['offer-knight', '5r1k/3n2pp/7N/q7/8/1Q6/1PPP4/2K5','b3g8'],
  ['queen-hang', '5r1k/6pp/8/8/8/1Q6/1PPP4/2K5','b3g8']
];
function fixture([name, pieces, move], black) {
  const ranks = black ? invert(pieces.split('/').reverse().join('/')) : pieces;
  const fen = ranks+(black ? ' b' : ' w')+' - - 0 1';
  const played = black ? reflect(move) : move;
  const board = new Chess(fen);
  const king = board.board().flat().find(p => p?.type === 'k' && p.color !== board.turn());
  assert(!board.isAttacked(king.square, board.turn()) && !board.isGameOver());
  const moves = board.moves({verbose:true});
  assert(moves.length > 1);
  const san = board.move(played).san;
  const mateNext = b => b.moves().some(m => m.endsWith('#'));
  if (name.startsWith('offer') || name === 'extra-rooks') {
    assert.equal(board.moves().length, 1);
    const forced = board.move(board.moves()[0]);
    assert(forced.captured === 'q' && forced.piece === 'r');
    assert(mateNext(board));
  }
  if (name === 'unprotected' || name === 'queen-hang') {
    const capture = board.moves({verbose:true}).find(m => m.piece === 'k' && m.captured === 'q');
    board.move(capture);
    assert(!mateNext(board));
  }
  if (name === 'stalemate') assert(board.isStalemate());
  if (['queen-bait','stalemate'].includes(name)) assert(moves.some(m => m.san.endsWith('#')));
  if (['queen-bait','draw-defense','back-rank'].includes(name)) {
    assert(mateNext(board));
    const alt = new Chess(fen);
    assert(moves.some(m => {
      alt.move(m);
      const safe = name === 'draw-defense' ? alt.isDraw() : !mateNext(alt);
      alt.undo();
      return safe;
    }));
  }
  return {id:name+(black ? '-b' : '-w'), fen, played, san, black};
}
const cases = subjects.flatMap(c => [fixture(c,false),fixture(c,true)]);
const cleanups = [];
const a = app({after:f => cleanups.push(f)});
const calibration = a.context.__publicCalibration;
a.run('CALIB = __publicCalibration; BOOK = {}');
// The real verification code updates derived scores and labels. Do not render
// or save them. No synthetic review should enter a user's archive.
for (const name of ['paintBoard','renderBestArrow','renderReview','renderStats','renderGraph','renderMoves','saveToLibrary']) {
  a.replace(name, () => {});
}

function load(c, build) {
  const pgn = '[SetUp "1"]\n[FEN "'+c.fen+'"]\n\n'+(c.black?'1... ':'1. ')+c.san+' *';
  const s = loadGame(a,pgn);
  assert.equal(s.total,1);
  assert.equal(s.positions[0].fen,c.fen);
  const move = s.positions[1];
  assert.equal(move.from+move.to,c.played);
  s.activeEngineBuild = build;
  Object.assign(s.settings,{enginePath:build, engineDepth:16, engineHash:16, engineSkill:20, classifyLines:1});
  return s;
}

function classify(s, root, build) {
  // Counterfactual labels only. The other scoring protocol is never invoked.
  s.bests[0] = {...root,calibration:{...root.calibration,build}};
  a.call('classifyLine',s);
  return s.classif[1];
}
function grid(black) {
  const quiet = fixture(['quiet',new Chess().fen().split(' ')[0],'a2a3'],black);
  const s = load(quiet,'nnue');
  const bestmove = black ? 'e7e5' : 'e2e4';
  assert(new Chess(quiet.fen).moves({verbose:true}).some(m=>m.lan===bestmove));
  const rows = [];
  for (const cp of [-600,-300,-100,0,100,300,600]) {
    for (const drop of [1,20,40,60,80,100,120,160,200,250,300,400,600]) {
      const root = {score:{cp},playedScore:{cp:cp-drop},bestmove,lines:[]};
      const first = classify(s,root,'nnue');
      const second = classify(s,root,'sf19lite');
      assert(first && second);
      rows.push({cp,drop,first,second});
    }
  }
  return rows;
}

function gridSummary() {
  const rows = grid(false);
  assert.deepEqual(rows,grid(true));
  const changed = rows.filter(r=>r.first!==r.second);
  const transitions = {};
  for (const r of changed) {
    const key = r.first+' -> '+r.second;
    transitions[key] = (transitions[key] || 0)+1;
  }
  return {pairs:rows.length, changed:changed.length, transitions,
    intoSerious:rows.filter(r=>!serious(r.first)&&serious(r.second)).length,
    outOfSerious:rows.filter(r=>serious(r.first)&&!serious(r.second)).length,
    evenStart:rows.filter(r=>r.cp===0)};
}

// Bridge the actual browser UCI parser to the bundled WASM command line.
// Run in this standalone Node process, never in the extension.
class PipeWorker {
  constructor(url) {
    const file = url.split('#')[0];
    assert(Object.values(builds).includes(file));
    this.host = new Host(file);
    const child = this.host.child;
    this.exit = once(child, 'exit');
    createInterface({input:child.stdout}).on('line', data => this.onmessage?.({data}));
    child.once('exit', () => { if (!this.closed) this.onerror?.({message:'unexpected engine exit'}); });
  }
  postMessage(command) { this.host.send(command); }
  terminate() { this.closed = true; this.host.close(); }
}

async function operation(build, fn) {
  const file = builds[build];
  const engine = new Engine(file);
  engine.buildKey = build;
  let timeout = false;
  const timer = setTimeout(()=>{timeout=true;engine.terminate();},10000);
  try {
    await engine.setOptions({Hash:16,'Skill Level':20});
    assert(engine.identity.startsWith('Stockfish '+(build==='nnue'?18:19)+' '));
    return await fn(engine);
  } catch (e) {
    if (timeout) throw Error('timeout');
    throw e;
  } finally {
    clearTimeout(timer);
    engine.terminate();
    await engine.worker?.exit;
  }
}

async function analyze(c,build) {
  const s = load(c,build);
  const history = a.call('searchHistory',s.positions,0);
  const root = await operation(build, engine => analyseCalibratedPosition(engine,{
    fen:c.fen, history, played:c.played, settings:s.settings, calibration
  }));
  assert(new Chess(c.fen).moves({verbose:true}).some(m=>m.lan===root.bestmove));
  const other = build==='nnue'?'sf19lite':'nnue';
  const alternate = classify(s,root,other);
  s.bests[0] = root;
  s.evals = [a.call('whiteRel',root.score,c.fen), a.call('whiteRel',root.playedScore,c.fen)];
  a.call('computeDerived');
  const first = s.classif[1];
  assert(first);
  const scoring = () => JSON.stringify([root.score,root.playedScore,root.lines,root.ratingEvidence,s.calibrated,s.acc]);
  const before = scoring();
  let verification = null;
  if (s.brilliantChecks.includes(0)) {
    const result = await operation(build, engine => engine.analyse(c.fen,16,2,history));
    const key = a.call('panelContextKey',0);
    const accepted = a.call('rememberAnnotationSearch',0,key,2,result);
    verification = {accepted, scores:result.lines.map(l=>l.score), sameTop:result.bestmove===root.bestmove};
    assert.equal(scoring(),before);
  }
  return {id:c.id, first, final:s.classif[1], alternate, verification,
    top:root.bestmove===c.played, best:root.score, played:root.playedScore};
}

// Search settings crossed for the discrepant composed board only. Feed
// hand-paired scores to the classifier without creating a calibrated review.
async function diagnose(c,build) {
  const s = load(c,build);
  const history = a.call('searchHistory',s.positions,0);
  const budget = build==='nnue' ? {kind:'nodes',value:20000} : {kind:'depth',value:16};
  const root = await operation(build, async engine => {
    await engine.setOptions({Hash:budget.kind==='nodes'?32:16,UCI_ShowWDL:true,UCI_LimitStrength:false});
    const search = searchMove => engine.analyse(c.fen,16,1,history,null,{budget,cold:true,requireExact:true,searchMove});
    let best;
    try { best = await search(null); }
    catch(e) {
      if (!e.scoringMove) throw e;
      best = await search(e.scoringMove);
    }
    const played = best.bestmove===c.played ? best : await search(c.played);
    return {...best,playedScore:played.score};
  });
  return {id:c.id, build, budget, best:root.score, played:root.playedScore,
    curve18:classify(s,root,'nnue'), curve19:classify(s,root,'sf19lite')};
}

const originalWorker = globalThis.Worker;
try {
  const report = {grid:gridSummary(), engines:{},diagnostic:[]};
  if (!process.argv.includes('--grid-only')) {
    globalThis.Worker = PipeWorker;
    for (const [build,file] of Object.entries(builds)) {
      await engineConfig(file);
      const rows = report.engines[build] = [];
      if (!process.argv.includes('--diagnostic-only')) for (const c of cases) {
        try { rows.push(await analyze(c,build)); }
        catch (e) {
          rows.push({id:c.id, error:e.message});
          console.error(build,c.id,e.stack);
          process.exitCode = 1;
        }
      }
      for (const c of cases.filter(c=>c.id.startsWith('unprotected-'))) {
        try { report.diagnostic.push(await diagnose(c,build)); }
        catch (e) {
          report.diagnostic.push({id:c.id,build,error:e.message});
          console.error(build,c.id,e.stack);
          process.exitCode = 1;
        }
      }
    }
  }
  console.log(JSON.stringify(report));
} finally {
  if (originalWorker === undefined) delete globalThis.Worker;
  else globalThis.Worker = originalWorker;
  for (const f of cleanups) f();
}
