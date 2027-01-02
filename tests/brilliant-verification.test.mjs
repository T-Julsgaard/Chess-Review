import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {LANGUAGES, loadLanguage} from '../lib/i18n/index.js';
import {app, loadGame, branch, fakeEngine, settle} from './helpers/app.mjs';

// Composed positions. Scores here are controlled inputs to the app, not an
// engine benchmark. The mating lines and fork defenses are checked legally.
const mate = '5r1k/p2n2pp/7N/3Q4/q7/8/PPP5/1K6 w - - 0 1';
const anotherWin = mate.replace('1K6', '1K1R4');
const refund = 'r4r1k/p2n2np/5b1N/3Q4/1q6/8/P1P5/1RK5 w - - 0 1';
const reflected = '1rk5/p1p5/8/1Q6/3q4/5B1n/P2N2NP/R4R1K b - - 0 1';
const fork = '4bk2/5pp1/q7/1N6/8/8/5PP1/4R1K1 w - - 0 1';
const pgn = (fen, san) => `[SetUp "1"]\n[FEN "${fen}"]\n\n${fen.includes(' b ') ? '1...' : '1.'} ${san} *`;
const line = (pv, score, multipv) => ({pv, score, multipv, bound:'exact', depth:16});

function setup(t, fen, score = {mate:2}) {
  const a = app(t), black = fen === reflected;
  const S = loadGame(a, pgn(fen, black ? 'Qg1+' : 'Qg8+'), [{mate:black ? -2 : 2}, {mate:black ? -1 : 1}]);
  const bestmove = black ? 'd4g1' : 'd5g8';
  Object.assign(S.settings, {engineDepth:16, coachEngineReplies:true, classifyLines:1, engineLines:1});
  S.activeEngineBuild = 'nnue';
  S.bests[0] = {bestmove, score, playedScore:score, lines:[line(bestmove, score, 1)],
    calibration:{version:a.context.__publicCalibration.version, build:'nnue', qualityVersion:null}};
  a.call('computeDerived');
  t.after(() => a.call('stopPanelPrecalculation'));
  return a;
}

function verification(S, alternative = {cp:-120}) {
  const {bestmove, score, lines} = S.bests[0];
  return {bestmove, score, lines:[structuredClone(lines[0]), line(bestmove === 'd4g1' ? 'h3f2' : 'h6f7', alternative, 2)]};
}

async function background(a, result) {
  const S = a.state, calls = [];
  a.call('buildUI'); a.call('buildBoard');
  a.replace('waitForBackgroundAnalysis', async () => true);
  a.replace('backgroundAnalysisBusy', () => false);
  a.replace('createEngine', async () => fakeEngine(async (fen, depth, count, history) => {
    calls.push([fen, depth, count, history.initialFen, ...history.moves]);
    return result;
  }));
  a.call('schedulePanelPrecalculation');
  await new Promise(resolve => setTimeout(resolve, 0));
  await a.run('panelWarmJob.promise');
  await settle();
  assert.deepEqual(calls, [[S.positions[0].fen, 16, 2, S.positions[0].fen]]);
}

for (const [label, fen, other, expected] of [
  ['only winning queen sacrifice', mate, {cp:-380}, 'brilliant'],
  ['another easy win', anotherWin, {cp:585}, 'best'],
  ['another mate', mate, {mate:4}, 'best'],
  ['forced mate despite an available material refund', refund, {cp:-125}, 'brilliant'],
  ['Black mating despite an available material refund', reflected, {cp:-125}, 'brilliant'],
]) test('one-line verification: ' + label, async t => {
  const a = setup(t, fen), S = a.state;
  const original = () => JSON.stringify([S.evals, S.bests[0].score, S.bests[0].playedScore, S.bests[0].lines,
    S.acc, S.accMove, S.accElo, S.calibrated]);
  const before = original();
  assert.equal(S.classif[1], 'best');
  assert.deepEqual(Array.from(S.brilliantChecks), [0]);
  await background(a, verification(S, other));
  assert.equal(S.classif[1], expected);
  assert.equal(original(), before);
  assert.equal(S.settings.classifyLines, 1);
  assert.equal(a.run('panelLineCache.size'), 0);
  assert.equal(a.call('annotationRoot', 0).lines.length, 1, 'Great and statistics still see one line');
  assert.equal(S.brilliantChecks.length, 0);
  assert.equal(S.counts[S.positions[1].color].brilliant, Number(expected === 'brilliant'));
  const saved = a.store['analysis:' + a.call('currentGameId')];
  assert.ok(saved.bests[0].annotationSearch);
  a.call('resetLiveEngine');
  S.bests = structuredClone(saved.bests); S._sacCache = [];
  a.call('computeDerived'); a.call('schedulePanelPrecalculation');
  assert.equal(a.run('panelWarmJob'), null);
  assert.equal(S.classif[1], expected);
  if (expected === 'brilliant') {
    assert.match(a.call('playedMoveExplanation', 1).summary, /sacrifices the queen to force mate/);
    const v = branch(a); a.call('classifyVariationMoves');
    assert.equal(v.positions[1].classif, 'brilliant');
    assert.match(a.call('playedMoveExplanation', 1, v).summary, /queen to force mate/);
  }
});

test('a refund exception requires forced capture, a legal quiet mate and paired mate in two', t => {
  const c = new Chess(refund);
  c.move('Qg8+'); assert.deepEqual(c.moves(), ['Rxg8']); c.move('Rxg8');
  assert.ok(c.moves().includes('Rxb4')); c.move('Nf7#'); assert.ok(c.isCheckmate());
  const a = setup(t, refund), S = a.state, root = S.bests[0];
  assert.equal(S._offers[1].mateOnly, true);
  root.lines.push(line('b1b4', {cp:-100}, 2));
  for (const score of [{mate:2}, {mate:3}, {cp:800}, {cp:0}, {mate:-2}]) {
    root.score = root.playedScore = root.lines[0].score = score;
    a.call('computeDerived');
    assert.equal(S.classif[1] === 'brilliant', score.mate === 2);
  }
  root.score = root.lines[0].score = {mate:2};
  delete root.playedScore;
  a.call('computeDerived');
  assert.equal(S.classif[1], 'best');
  const escape = new Chess(refund.replace('p2n2np', 'p2n2rp'));
  const offer = escape.move('Qg8+');
  assert.deepEqual(escape.moves(), ['Rfxg8', 'Rgxg8']);
  assert.equal(a.call('isSacrifice', offer), false);
});

test('an automatic search cannot override conflicting, stale, illegal or bounded evidence', t => {
  const a = setup(t, mate), S = a.state, root = S.bests[0], key = a.call('panelContextKey', 0);
  for (const edit of [
    r => r.lines[1].pv = r.bestmove, r => r.lines[1].pv = 'a1a8', r => r.lines[1].bound = 'lowerbound',
    r => r.lines[0].depth--, r => r.lines[1].depth--, r => r.lines[1].score = {mate:0},
    r => r.lines[0].score = {cp:-500}, r => r.lines[0].score = {mate:3},
    r => {r.bestmove = 'h6f7'; r.lines[0].pv = 'h6f7'; r.lines[1].pv = 'd5g8';},
  ]) {
    const result = verification(S); edit(result);
    root.annotationSearch = {key, count:2, result};
    a.call('computeDerived'); assert.equal(S.classif[1], 'best');
  }
  root.annotationSearch = {key:key + 'stale', count:2, result:verification(S)};
  a.call('computeDerived'); assert.equal(S.classif[1], 'best');
  assert.deepEqual(Array.from(S.brilliantChecks), [0]);
  delete root.annotationSearch; delete root.playedScore;
  a.call('computeDerived'); assert.equal(S.brilliantChecks.length, 0);
});

test('a decisive centipawn score needs a confirmed winning top move and a weaker alternative', async t => {
  const a = setup(t, mate, {cp:650}), S = a.state;
  await background(a, verification(S, {cp:0}));
  assert.equal(S.classif[1], 'brilliant');
  const root = S.bests[0], saved = root.annotationSearch.result;
  saved.lines[0].score = {cp:-300};
  a.call('computeDerived'); assert.equal(S.classif[1], 'best');
  saved.lines[0].score = {cp:620};
  saved.lines[1].score = {cp:500};
  a.call('computeDerived'); assert.equal(S.classif[1], 'best');
  saved.lines[1].score = {cp:0};
  root.lines[0].bound = 'upperbound';
  a.call('computeDerived'); assert.equal(S.classif[1], 'best');
});

test('non-sacrifices and non-top moves do not trigger automatic engine work', t => {
  const a = setup(t, mate), S = a.state;
  S.bests[0].bestmove = 'h6f7';
  a.call('computeDerived');
  assert.equal(S.brilliantChecks.length, 0);
  loadGame(a, '1. e4');
  S.bests[0] = {bestmove:'e2e4', score:{cp:800}, playedScore:{cp:800}, lines:[line('e2e4', {cp:800}, 1)]};
  a.call('computeDerived'); a.call('schedulePanelPrecalculation');
  assert.equal(S.brilliantChecks.length, 0);
  assert.equal(a.run('panelWarmJob'), null);
});

test('forced fork explains the offer, but a quiet check is not proof of safe recovery', t => {
  const a = app(t), S = loadGame(a, pgn(fork, 'Rxe8+'));
  S.settings.engineLines = S.settings.classifyLines = 1;
  S.bests[0] = {bestmove:'e1e8', score:{cp:438}, playedScore:{cp:438}, lines:[line('e1e8', {cp:438}, 1)]};
  S.bests[1] = {bestmove:'f8e8', lines:[line('f8e8 b5c7 e8d7 c7a6', {cp:-438}, 1)]};
  a.call('computeDerived');
  assert.equal(S.classif[1], 'brilliant');
  assert.equal(S.brilliantChecks.length, 0);
  const explanation = a.call('playedMoveExplanation', 1);
  assert.match(explanation.summary, /rook.*fork.*Nc7\+/);
  assert.equal(explanation.summaryParts.find(p => p.move).move.uci, 'f8e8 b5c7');
  S.bests[1].lines[0].bound = 'upperbound';
  assert.doesNotMatch(a.call('playedMoveExplanation', 1).summary, /fork/);
  for (const backRank of [false, true]) {
    const board = new Chess(backRank ? fork.replace('5PP1', '1r3PPP') : fork);
    board.move('Rxe8+'); board.move('Kxe8'); board.move('Nc7+');
    assert.equal(board.moves().length, 4);
    for (const reply of board.moves()) {
      board.move(reply); board.move('Nxa6');
      assert.equal(board.moves().includes('Rb1#'), backRank);
      board.undo(); board.undo();
    }
  }
});

test('Brilliant explanations use the fitted summary in both modes and localize the offer', async t => {
  const a = setup(t, mate), S = a.state;
  S.bests[0].lines = verification(S).lines;
  S.idx = 1;
  a.call('computeDerived');
  for (const reviewMode of ['normal', 'dopamine']) {
    S.settings.reviewMode = reviewMode;
    const comment = a.call('renderMoveComment');
    assert.match(comment.querySelector('.ip-text.ip-explanation-limited').textContent, /queen to force mate/);
    assert.equal(comment.querySelector('.engine-explanation-detail'), null);
  }
  for (const {id} of LANGUAGES) {
    await loadLanguage(id);
    a.call('applyUiLanguage', id);
    const explanation = a.call('playedMoveExplanation', 1);
    assert.doesNotMatch(explanation.summary, /[\r\n]/);
    assert.equal(explanation.detail, '');
    if (id !== 'en') assert.match(explanation.summary, /g8/, id);
  }
});

test('Insights name an unmoved queen and explain a defensive stalemate offer', t => {
  const a = app(t);
  loadGame(a, pgn('1k4r1/8/8/8/8/8/P7/K6Q w - - 0 1', 'a3 Rh8 2. a4'));
  a.call('computeDerived');
  assert.match(a.call('playedMoveExplanation', 3).summary, /queen on h1.*level/);
  loadGame(a, pgn('8/8/8/8/R7/6k1/5q2/7K w - - 0 1', 'Rg4+'));
  a.call('computeDerived');
  assert.match(a.call('playedMoveExplanation', 1).summary, /rook on g4.*stalemate/);
});
