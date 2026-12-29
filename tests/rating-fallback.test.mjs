import test from 'node:test';
import assert from 'node:assert/strict';
import {app, fakeEngine, loadGame} from './helpers/app.mjs';
import {calibratedReview, ratingSearchPlan} from '../lib/calibrated-review.js';
import {contextualRating, contextPeers, movesOnlyRating} from '../lib/public-scoring.js';
import {computerGame} from '../lib/computer-game.js';
import {Chess} from '../lib/chess.js';
import calibration from '../data/calibration.json' with {type: 'json'};

// Synthetic decisions on a legal opening, independent of any real account or bot.
const line = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7';
const pgn = (white, black) => '[WhiteElo "' + white + '"]\n[BlackElo "' + black + '"]\n\n' + line;
const moves = new Chess();
moves.loadPgn(line);

test('the bundled peer limits use effective sample size, with no fixed rating cutoffs', () => {
  for (const [model, cases] of [
    [calibration.context.model, [[400,false], [467,false], [468,true], [1500,true], [2717,true], [2718,false]]],
    [calibration.context.sf19.model, [[400,true], [3021,true], [3022,false]]],
  ]) {
    for (const [rating, supported] of cases) {
      assert.equal(contextPeers(rating, model).supported, supported);
      for (const quality of [0, 60, 100]) {
        const estimate = contextualRating(rating, quality, 10, model);
        assert.equal(estimate.adjusted, supported);
        if (!supported) assert.equal(estimate.rating, rating); // Historical model convention only.
      }
    }
  }
});

async function analyse(t, build, game, top = true) {
  const a = app(t), S = loadGame(a, game);
  S.players = a.call('derivePlayers', a.call('parseHeaders', game), {}, '').players;
  Object.assign(S.settings, {enginePath: build, engineDepth: 16, engineHash: 16, engineSkill: 20,
    classifyLines: 1, engineWorkers: 1, accuracyDesign: 'phases-band'});
  a.call('computeDerived'); a.call('buildUI');
  for (const name of ['schedulePanelPrecalculation', 'renderEngineCurrent', 'saveToLibrary']) a.replace(name, () => {});
  const fixed = [];
  a.replace('createEngine', async () => ({...fakeEngine(async (fen, depth, lines, history, progress, config) => {
    const i = history.moves.length, next = S.positions[i + 1], played = next && next.from + next.to;
    const legal = new Chess(fen).moves({verbose: true});
    if (config.budget.kind === 'nodes' && !config.searchMove) fixed.push(i);
    const bestmove = config.searchMove || (top && played) || legal.find(m => m.lan !== played).lan;
    const score = config.searchMove ? {cp: -200, wdl: [100, 400, 500]} : {cp: 0, wdl: [300, 400, 300]};
    return {bestmove, score, lines: [{pv: bestmove, score, depth, multipv: 1, bound: 'exact'}]};
  }), buildKey: build}));
  await a.call('startAnalysis');
  assert.equal(S.analysisError, null);
  const saved = {pgn: game, settingsKey: a.call('analysisSettingsKey'), engineBuild: build,
    bests: structuredClone(S.bests), evals: structuredClone(S.evals)};
  return {a, S, fixed, saved};
}

for (const [build, unsupported] of [['nnue', 400], ['sf19lite', 3200]]) {
  for (const color of ['w', 'b']) test(build + ' ' + color + ' uses moves when peers are insufficient', async t => {
    const other = color === 'w' ? 'b' : 'w';
    const game = color === 'w' ? pgn(unsupported, 1500) : pgn(1500, unsupported);
    const {a, S, fixed, saved} = await analyse(t, build, game);
    const result = S.calibrated[color];
    assert.equal(result.accuracy, 100);
    assert.equal(result.ratingMethod, 'moves');
    assert.equal(result.decisions, 10);
    assert.equal(result.rating, calibratedReview(S.positions, S.bests, calibration, {}, 'moves')[color].rating);
    assert.notEqual(a.call('estimateElo', 100, unsupported, color), unsupported);
    assert.equal(S.calibrated[other].ratingMethod, 'context');
    if (build === 'nnue') {
      assert.equal(fixed.length, 10);
      assert.ok(fixed.every(i => S.positions[i + 1].color === color));
    }
    const weak = await analyse(t, build, game, false);
    assert.ok(weak.S.calibrated[color].rating < result.rating);
    assert.ok(weak.S.calibrated[other].rating < S.calibrated[other].rating);
    assert.equal(a.call('canRestoreAnalysis', saved), true);
    for (const mutate of [root => {delete root.ratingEvidence;}, root => {root.ratingEvidence.candidateVersion = 'stale';},
      root => {root.ratingEvidence.played = {wdl: [1,2,3]};}]) {
      const bad = structuredClone(saved);
      mutate(bad.bests[color === 'w' ? 0 : 1]);
      assert.equal(a.call('canRestoreAnalysis', bad), false);
      assert.equal(calibratedReview(S.positions, bad.bests, calibration, S.players)[color].rating, null);
    }
    const doc = a.dom.window.document, node = doc.querySelector('[data-rating-method="moves"]');
    assert.match(node.textContent, /≈\s*\d/);
    node.focus();
    assert.equal(doc.querySelector('.q-tip-nm').textContent, 'Moves only');
    assert.match(doc.querySelector('.q-tip-body').textContent, /Lichess blitz.*nearest 50/);
    a.state.settings.ratingMode = 'moves';
    assert.equal(a.call('reusableRatingAnalysis', saved), build === 'sf19lite');
  });

  test(build + ' uses only moves from the bot score sheet, with no rating headers', async t => {
    const {pgn: game} = computerGame({computerGame: {top: 'Bot', bottom: 'Player', moves: moves.history(), result: '1-0'}});
    assert.doesNotMatch(game, /WhiteElo|BlackElo/);
    const {S} = await analyse(t, build, game);
    for (const color of ['w', 'b']) {
      assert.equal(S.calibrated[color].ratingMethod, 'moves');
      assert.ok(Number.isFinite(S.calibrated[color].rating));
    }
  });
}

test('SF18 skips impossible fallback searches and shows a dash for the side with nine moves', async t => {
  const {a, S, fixed, saved} = await analyse(t, 'nnue', pgn(400, 400).replace(/ Nbd7$/, ''));
  assert.equal(fixed.length, 10);
  assert.ok(Number.isFinite(S.calibrated.w.rating));
  const ten = S.calibrated.w.ratingMoves;
  assert.equal(movesOnlyRating([{...ten[0], eligible: false}, ...ten.slice(1)], calibration.movesOnly.sf18.model), null);
  assert.equal(S.calibrated.b.rating, null);
  assert.equal(a.call('canRestoreAnalysis', saved), true);
  assert.equal(a.dom.window.document.querySelectorAll('.acc-elo')[1].textContent, '—');
  assert.match(a.dom.window.document.querySelectorAll('.acc-elo')[1].getAttribute('aria-description'), /10 non-forced/);
  for (const rating of ['?', '', 0, -1, 5001, Infinity]) {
    const plan = ratingSearchPlan(S.positions, {w: {rating}, b: {rating}}, 'context', calibration, 'nnue');
    assert.deepEqual(plan, {w: true, b: false});
  }
});

test('a supported median can genuinely match the recorded rating even with moves evidence', async t => {
  const {S} = await analyse(t, 'nnue', pgn(400, 400));
  const model = {bandwidth: 200, peers: Array.from({length: 32}, () => ({weight: 1, rating: 400, quality: 100}))};
  const synthetic = {...calibration, context: {...calibration.context, model}};
  const scores = calibratedReview(S.positions, S.bests, synthetic, S.players);
  assert.equal(scores.w.rating, 400);
  assert.equal(scores.w.ratingMethod, 'context');
  assert.notEqual(scores.w.rating, S.calibrated.w.rating);
});
