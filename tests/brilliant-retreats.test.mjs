import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {app, loadGame, branch, fakeEngine, settle} from './helpers/app.mjs';

// Reconstructed before 39...Qg5. Six half-moves since 36.Kxf2.
const skewer = '2r3k1/6p1/7p/1N1p1q1n/3Rp1B1/2P1P2P/6P1/6K1 b - - 6 39';
const tactical = skewer.replace('2P1P2P/6P1', '2P1P2P/3N2P1');
const pgn = (fen, moves) => `[SetUp "1"]\n[FEN "${fen}"]\n\n${moves} *`;
const line = (pv, score, multipv=1) => ({pv, score, multipv, bound:'exact', depth:16});
function root(move, score, other, alternative) {
  const lines = [line(move, score)];
  if (other) lines.push(line(other, alternative, 2));
  return {bestmove:move, score, lines};
}

test('a skewer can leave a choice between giving up an exchange and a whole rook', t => {
  const a = app(t), c = new Chess(skewer);
  assert.deepEqual(c.attackers('f5','w'), ['g4']);
  const loss = () => a.call('exchangeGain', c, 'c8', {nodes:0, maxNodes:128});
  c.move('Qf8');
  assert.equal(loss(), 2);
  c.move('Bxc8'); c.move('Qxc8');
  c.load(skewer);
  const offer = {}, move = c.move('Qg5');
  assert.equal(loss(), 5);
  assert.equal(a.call('isSacrifice', move, offer), true);
  assert.equal(offer.square, 'c8');
  assert.equal(offer.retreat, true);
  // A pawn on e7 takes away Qf8. Saving the rook by simply leaving
  // the queen to be taken is no longer evidence of a voluntary choice.
  c.load(skewer.replace('6p1', '4P1p1'));
  assert.equal(a.call('isSacrifice', c.move('Qg5')), false);
});

test('only a real material threat makes a quiet defender withdrawal a retreat', t => {
  const a = app(t);
  for (const [fen, retreat] of [
    ['3r3k/8/8/3R4/8/8/2b5/K2Q4 w - - 0 1', true],
    ['2kr4/8/8/3R4/8/8/2b5/K1RQ4 w - - 0 1', false], // bishop pinned to c8
    ['3r3k/8/8/3R4/8/8/8/K2Q4 w - - 0 1', false],
  ]) {
    const S = loadGame(a, pgn(fen, '1. Qe1'));
    S.bests[0] = root('d1e1', {cp:0}, 'd1d2', {cp:-15});
    a.call('computeDerived');
    assert.equal(S._offers[1].square, 'd5');
    assert.equal(!!S._offers[1].retreat, retreat);
    assert.equal(S.classif[1], retreat ? 'best' : 'brilliant');
    S.bests[0].lines[1].score = {cp:-200};
    a.call('computeDerived');
    assert.equal(S.classif[1], 'brilliant', 'a resource that saves the game can qualify');
  }
});

// Controlled scores isolate the same-depth comparison from engine variability.
for (const [name, fen, cp, top, alternative, expected] of [
  ['reported queen retreat', skewer, 622, 596, 476, 'best'],
  ['another clear win', skewer, 622, 726, 515, 'best'],
  ['two sound defenses below the win threshold', skewer, 350, 350, 300, 'best'],
  ['a real tactical sacrifice with a knight on d2', tactical, 350, 399, 0, 'brilliant'],
  ['top searches straddling +5 with no winning alternative', tactical, 510, 490, 0, 'brilliant'],
]) test('SF19 checks the alternative for ' + name, async t => {
  const a = app(t), S = loadGame(a, pgn(fen, '39... Qg5'));
  S.settings.enginePath = S.activeEngineBuild = 'sf19lite';
  Object.assign(S.settings, {classifyLines:2, engineLines:2, engineDepth:16});
  S.bests[0] = {...root('f5g5', {cp}), playedScore:{cp},
    calibration:{build:'sf19lite', nodes:20000, version:a.context.__publicCalibration.version}};
  a.call('computeDerived'); a.call('buildUI'); a.call('buildBoard');
  assert.deepEqual([...S.offerChecks], [0]);
  const numbers = () => JSON.stringify([S.evals, S.bests[0].score, S.bests[0].playedScore, S.acc, S.calibrated]);
  const before = numbers(), calls = [];
  a.replace('backgroundAnalysisBusy', () => false);
  a.replace('waitForBackgroundAnalysis', async job => !job.cancelled);
  a.replace('createEngine', async () => ({...fakeEngine(async (_, depth, count, history, progress, options) => {
    calls.push([count, depth, history.initialFen, options.cold]);
    return count === 1 ? root('f5g5', {cp}) : root('f5g5', {cp:top}, 'f5f8', {cp:alternative});
  }), buildKey:'sf19lite', identity:'Stockfish 19 Lite'}));
  t.after(() => a.call('stopPanelPrecalculation'));
  a.call('schedulePanelPrecalculation');
  await new Promise(resolve => setTimeout(resolve, 0));
  await a.run('panelWarmJob.promise'); await settle();
  assert.deepEqual(calls, [[1,16,fen,true],[2,16,fen,true]]);
  assert.equal(S.classif[1], expected);
  assert.equal(S.counts.b.brilliant, Number(expected === 'brilliant'));
  assert.equal(S.offerChecks.length + S.brilliantChecks.length, 0);
  assert.equal(numbers(), before);
  const v = branch(a); a.call('classifyVariationMoves');
  assert.equal(v.positions[1].classif, expected);
  if (expected === 'brilliant') {
    S.bests[0].annotationSearch.result.lines[1].bound = 'lowerbound';
    a.call('computeDerived');
    assert.equal(S.classif[1], 'best');
  }
});

test('another easy win either side of +5 blocks even a direct sacrifice for both colors', t => {
  const a = app(t);
  for (const [fen, moves, played, other] of [
    ['7k/8/4p3/8/8/8/8/K2Q4 w - - 0 1', '1. Qd5', 'd1d5', 'd1e1'],
    ['k2q4/8/8/8/8/4P3/8/7K b - - 0 1', '1... Qd4', 'd8d4', 'd8e8'],
  ]) {
    const S = loadGame(a, pgn(fen, moves));
    S.settings.enginePath = 'sf19lite';
    for (const best of [{cp:499}, {cp:501}, {cp:800}, {mate:2}]) {
      for (const cp of [476, 498, 500, 515, 420, 0]) {
        if (best.cp < cp) continue;
        S.bests[0] = {...root(played, best, other, {cp}), playedScore:best};
        a.call('computeDerived');
        assert.equal(S.classif[1], cp >= 476 ? 'best' : 'brilliant', JSON.stringify({played,best,cp}));
      }
    }
  }
});
