import test from 'node:test';
import assert from 'node:assert/strict';
import {app, fakeEngine, loadGame, settle, deferred} from './helpers/app.mjs';
import {calibratedReview, ratingSearchPlan} from '../lib/calibrated-review.js';
import {contextualRating, contextPeers, movesOnlyRating} from '../lib/public-scoring.js';
import {computerGame} from '../lib/computer-game.js';
import {Chess} from '../lib/chess.js';
import {readFile} from 'node:fs/promises';
import {estimateDirect,loadDirectModel} from '../lib/developer-direct.js';
import {estimatePeers,loadPeerModel} from '../lib/developer-peers.js';

test.before(() => {
  test.mock.method(globalThis,'fetch',async url => {
    assert.equal(url.protocol,'file:');
    assert.match(url.pathname,/\/data\/developer\/e[0-9]+\.json\.gz$/);
    return new Response(await readFile(url));
  });
});
test.after(() => test.mock.restoreAll());

async function waitForRatings(doc) {
  for (let i=0;i<200 && doc.querySelector('.match-count:disabled');i++)
    await new Promise(resolve=>setTimeout(resolve,10));
  assert.equal(doc.querySelector('.match-count:disabled'), null);
}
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
  a.run('CALIB = __publicCalibration');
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
  await waitForRatings(a.dom.window.document);
  const saved = {pgn: game, settingsKey: a.call('analysisSettingsKey'), engineBuild: build,
    bests: structuredClone(S.bests), evals: structuredClone(S.evals)};
  return {a, S, fixed, saved};
}

test('SF19 shows a lower-confidence Performance only with enough weighted decisions after a decisive loss', async t => {
  const game = pgn(1250, 1700) + ' 11. c4 c6 12. Nc3 Qc7 13. a3 Re8 14. Ba2 Bf8';
  const {a, S, fixed} = await analyse(t, 'sf19lite', game);
  const doc = a.dom.window.document, model = await loadPeerModel(), searches = fixed.length;
  const buttons = () => [...doc.querySelectorAll('.rating-result .match-count')];
  const lost = {cp:-1200, wdl:[0,0,1000]};
  function setBlack(move, mistake = false) {
    const i = move * 2 - 1, root = S.bests[i];
    if (mistake) {
      root.bestmove = new Chess(S.positions[i].fen).moves({verbose:true}).find(m=>m.lan!==root.bestmove).lan;
    } else root.score = lost;
    root.playedScore = lost;
    Object.assign(root.ratingEvidence, {bestmove:root.bestmove, best:root.score, played:lost});
  }
  const refresh = () => {
    S.calibrated = calibratedReview(S.positions, S.bests, calibration, S.players);
    a.call('refreshOverviewRating');
  };
  const white = buttons()[0].textContent;
  setBlack(10, true);
  for (let move = 11; move <= 14; move++) setBlack(move);
  refresh();
  const peer = estimatePeers(S, model).b;
  assert.equal(peer.contributing, 10);
  // The full peer model retains the mistake and gives the lost ending zero weight.
  const prefix = {...S, positions:S.positions.slice(0,21), bests:S.bests.slice(0,21)};
  prefix.calibrated = calibratedReview(prefix.positions, prefix.bests, calibration, prefix.players);
  assert.equal(peer.value, estimatePeers(prefix,model).b.value);
  assert.ok(peer.quality < 100);
  const expected = '≈ ' + Math.round(peer.value / 50) * 50 + '*';
  assert.equal(buttons()[0].textContent, white);
  const button = buttons()[1];
  assert.equal(button.textContent, expected);
  assert.match(button.getAttribute('aria-label'), /Lower confidence/);
  assert.match(button.title, /10 of 14/);
  const dialogs = a.dom.window.HTMLDialogElement.prototype;
  dialogs.showModal = function() { this.open = true; };
  dialogs.close = function() { this.open = false; };
  button.click();
  assert.match(doc.querySelector('.match-review').textContent, /Lower confidence.*decisive mistake.*final 4 decisions/i);
  assert.equal(doc.querySelector('.match-estimate').textContent, expected.slice(0,-1));
  doc.querySelector('.match-close').click();
  await a.call('selectOverviewRating','moves');
  await waitForRatings(doc);
  assert.match(buttons()[1].textContent, /^≈ [0-9]+$/);
  await a.call('selectOverviewRating','context');
  assert.equal(buttons()[1].textContent, expected);
  // A separate zero-weight decision earlier in the game cannot pad the count.
  setBlack(3);
  refresh();
  assert.equal(buttons()[1].textContent,'Limited');
  assert.match(buttons()[1].getAttribute('aria-description'), /Only 9 qualified/);
  assert.equal(buttons()[0].textContent,white);
  assert.equal(fixed.length, searches);
});

test('Default switches both estimates in place and remembers the Engine preference', async t => {
  const {a, S, fixed} = await analyse(t, 'sf19lite', pgn(1250, 1700));
  const doc = a.dom.window.document;
  await a.call('setSetting', 'accuracyDesign', 'phases-modern');
  const choose = mode => doc.querySelector('[data-rating-mode="' + mode + '"]');
  const ratings = () => [...doc.querySelectorAll('.phase-rating-values .acc-elo')].map(n => [n.dataset.ratingMethod, n.textContent]);
  const initial = ratings(), count = fixed.length;
  const peers = estimatePeers(S, await loadPeerModel());
  assert.deepEqual(initial, ['w','b'].map(c => ['context', '≈ ' + Math.round(peers[c].value / 50) * 50]));
  const keep = [S.acc, S.gameStats, S.bests, S.evals, S.idx, S.batchGen];
  const upper = [...doc.querySelectorAll('.acc-players,.phase-summary,.phase-report')];
  const html = upper.map(n => n.outerHTML);
  assert.equal(choose('context').getAttribute('aria-pressed'), 'true');
  choose('moves').focus();
  choose('moves').click();
  await settle();
  assert.equal(a.store.settings.ratingMode, 'moves');
  assert.equal(doc.activeElement, choose('moves'));
  assert.equal(choose('moves').getAttribute('aria-pressed'), 'true');
  await waitForRatings(doc);
  const predicted = estimateDirect(S, await loadDirectModel(), calibration);
  assert.deepEqual(ratings(), ['w','b'].map(c => ['moves', '≈ ' + Math.round(predicted[c].value / 50) * 50]));
  assert.notDeepEqual(ratings(), initial);
  assert.ok(upper.every((node, i) => node.isConnected && node.outerHTML === html[i]));
  [S.acc, S.gameStats, S.bests, S.evals, S.idx, S.batchGen].forEach((value,i) => assert.equal(value,keep[i]));
  a.call('setAccuracyPage', 1);
  a.call('setAccuracyPage', 0);
  assert.equal(choose('moves').getAttribute('aria-pressed'), 'true');
  choose('moves').dispatchEvent(new a.dom.window.KeyboardEvent('keydown', {key:'ArrowLeft', bubbles:true}));
  await settle();
  assert.equal(doc.activeElement, choose('context'));
  assert.equal(a.store.settings.ratingMode, 'context');
  assert.deepEqual(ratings(), initial);
  assert.equal(fixed.length, count);
});

test('Default identifies mixed and missing peers without changing the saved selection', async t => {
  const {a, S} = await analyse(t, 'sf19lite', pgn(3200, 1500));
  S.meSide = 'b';
  await a.call('setSetting', 'accuracyDesign', 'phases-modern');
  const doc = a.dom.window.document;
  assert.match(doc.querySelector('.rating-caption').textContent, /White shows strength/);
  S.players.b.rating = null;
  a.call('computeDerived'); a.call('renderStats');
  assert.match(doc.querySelector('.rating-caption').textContent, /Showing strength/);
  assert.equal(S.settings.ratingMode, 'context');
  S.analyzing = true;
  a.call('renderStats');
  assert.equal(doc.querySelectorAll('.rating-switch button:disabled').length, 2);
});

test('Default requests only missing SF18 scores once, handles failure and cancels stale work', async t => {
  const {a, S} = await analyse(t, 'nnue', pgn(400, 1500));
  await a.call('setSetting', 'accuracyDesign', 'phases-modern');
  const doc = a.dom.window.document, phases = doc.querySelector('.phase-report');
  let saved, saves = 0;
  a.replace('saveToLibrary', () => {
    saves++;
    saved = {pgn:S.pgn, settingsKey:a.call('analysisSettingsKey'), engineBuild:'nnue', bests:S.bests, evals:S.evals};
  });
  const select = mode => a.call('selectOverviewRating', mode);
  await select('moves'); // The test harness rejects unexpected engine creation.
  assert.match(doc.querySelector('.rating-caption').textContent, /retry/);
  assert.equal(S.settings.ratingMode, 'context');
  const gate = deferred(), searched = [];
  a.replace('Engine', class {
    constructor() {
      return fakeEngine(async (fen, depth, lines, history) => {
        await gate.promise;
        const i = history.moves.length, next = S.positions[i + 1];
        searched.push(i);
        const bestmove = next.from + next.to, score = {cp:0,wdl:[300,400,300]};
        return {bestmove, score, lines:[{pv:bestmove,score,depth,multipv:1,bound:'exact'}]};
      });
    }
  });
  const pending = select('moves');
  assert.equal(doc.querySelector('.rating-progress').max, 10);
  await select('context');
  gate.resolve();
  await pending;
  assert.equal(S.settings.ratingMode, 'context');
  searched.length = 0;
  await select('moves');
  assert.equal(S.settings.ratingMode, 'moves');
  assert.equal(S.calibrated.b.ratingMethod, 'moves');
  assert.equal(phases, doc.querySelector('.phase-report'));
  assert.deepEqual(searched, [1,3,5,7,9,11,13,15,17,19]);
  await select('context');
  assert.equal(a.call('canRestoreAnalysis', saved), true);
  await select('moves');
  assert.equal(searched.length, 10);
  assert.equal(saves, 1);
});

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
    assert.match(node.getAttribute('aria-label'), /Strength/);
    assert.match(node.getAttribute('aria-description'), /Stockfish/);
    assert.equal(node.getAttribute('aria-haspopup'),'dialog');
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

test('SF18 skips impossible fallback searches and explains the minimum for the side with nine moves', async t => {
  const {a, S, fixed, saved} = await analyse(t, 'nnue', pgn(400, 400).replace(/ Nbd7$/, ''));
  assert.equal(fixed.length, 10);
  assert.ok(Number.isFinite(S.calibrated.w.rating));
  const ten = S.calibrated.w.ratingMoves;
  assert.equal(movesOnlyRating([{...ten[0], eligible: false}, ...ten.slice(1)], calibration.movesOnly.sf18.model), null);
  assert.equal(S.calibrated.b.rating, null);
  assert.equal(a.call('canRestoreAnalysis', saved), true);
  assert.equal(a.dom.window.document.querySelectorAll('.acc-elo')[1].textContent, 'Too short');
  assert.match(a.dom.window.document.querySelectorAll('.acc-elo')[1].getAttribute('aria-description'), /at least 10/);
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
