import test from 'node:test';
import assert from 'node:assert/strict';
import {app, loadGame, fakeEngine, deferred, settle} from './helpers/app.mjs';
import {Chess} from '../lib/chess.js';
import {analyseCalibratedPosition} from '../lib/calibrated-search.js';

function review(t, settings = {classifyLines: 2}) {
  const a = app(t), S = loadGame(a, '1. e4 e5 2. Nf3', [0, 0, 400, 400].map(cp => ({cp})));
  Object.assign(S.settings, {engineWorkers: 8}, settings);
  const c = a.context.__publicCalibration;
  S.players.w.rating = S.players.b.rating = 1500;
  S.activeEngineBuild = 'nnue';
  S.bests = S.positions.map((p, i) => ({
    bestmove: ['e2e4', 'c7c5', 'g1f3', 'b8c6'][i],
    score: {cp: [0, 0, 400, -400][i]}, playedScore: {cp: [0, -400, 400, -400][i]},
    lines: [], calibration: {version: c.version, build: 'nnue', qualityVersion: c.quality.candidateVersion},
  }));
  a.call('computeDerived'); a.call('buildUI'); a.call('buildBoard'); a.call('setAccuracyPage', 1);
  t.after(() => a.call('stopPanelPrecalculation'));
  return a;
}
function result(a, index, count = 2) {
  const S = a.state, legal = new Chess(S.positions[index].fen).moves({verbose: true}).map(move => move.lan);
  const bestmove = S.bests[index].bestmove;
  const moves = [bestmove, ...legal.filter(move => move !== bestmove)].slice(0, count);
  return {bestmove, score: {cp: index === 2 ? 400 : 0}, lines: moves.map((pv, rank) => ({
    pv, multipv: rank + 1, bound: 'exact', depth: S.settings.engineDepth,
    score: {cp: index === 2 && rank === 0 ? 400 : 0},
  }))};
}
function numbers(S) {
  return JSON.stringify({acc: S.acc, elo: S.accElo, moves: S.accMove, calibrated: S.calibrated, evals: S.evals,
    roots: S.bests.map(({annotationSearch, ...root}) => root)});
}
async function begin(a) { await new Promise(resolve => setTimeout(resolve, 0)); await settle(); }
function fastBackground(a) {
  a.replace('waitForBackgroundAnalysis', async job => !job.cancelled);
  a.replace('backgroundAnalysisBusy', () => false);
}

test('selecting one line skips the background pass', t => {
  const a = review(t, {classifyLines:1, engineLines:1}), S = a.state;
  assert.equal(S.settings.classifyLines, 1);
  assert.equal(S.settings.engineLines, 1);
  a.call('schedulePanelPrecalculation');
  assert.equal(a.run('panelWarmJob'), null);
  S.settingsTab = 'engine'; a.run('UI.settings.hidden = false'); a.call('renderSettings');
  const doc = a.dom.window.document;
  assert.equal(doc.querySelector('[data-setting="classifyLines"].on').dataset.value, '1');
  assert.doesNotMatch(doc.querySelector('#settings').textContent, /Results appear after the first/);
  assert.match(a.run('ENGINE_INFO.classifyLines'), /checks them in the background/);
  assert.doesNotMatch(doc.querySelector('#settings').textContent, /require 1 analysis line/);
  for (const count of [1, 2, 3]) {
    const legacy = {enginePath: 'nnue', classifyLines: count};
    a.call('migrateEngineSettings', legacy);
    assert.equal(legacy.classifyLines, count);
    assert.equal(legacy.engineLines, count);
  }
});

for (const count of [2, 3]) test(`the scoring pass still requests one line with ${count} annotation lines selected`, async t => {
  const a = review(t), requests = [];
  const engine = {...fakeEngine(async (...args) => {
    requests.push(args); return {score: {cp: 0}, bestmove: 'e2e4', lines: []};
  }), buildKey: 'nnue'};
  const scored = await analyseCalibratedPosition(engine, {fen: new Chess().fen(), history: {initialFen: new Chess().fen(), moves: []},
    played: 'e2e4', settings: {...a.state.settings, engineDepth: 16, classifyLines: count}, calibration: a.context.__publicCalibration});
  assert.deepEqual(requests.map(args => args[2]), [1]);
  assert.equal(scored.calibration.qualityVersion, a.context.__publicCalibration.quality.candidateVersion);
});

test('background results upgrade Best to Great, update the visible Quality tab and badge, persist, and preserve numerical scores', async t => {
  const a = review(t), S = a.state, before = numbers(S), roots = [...S.bests];
  assert.equal(S.classif[3], 'best'); S.idx = 3;
  const options = [], searches = [];
  fastBackground(a);
  assert.ok(a.dom.window.document.querySelector('[data-category="great"]'), 'Quality starts visible');
  a.replace('createEngine', async opts => {
    options.push(opts);
    return fakeEngine(async (fen, depth, count, history) => {
      const index = S.positions.findIndex(p => p.fen === fen);
      searches.push({index, depth, count, history}); return result(a, index, count);
    });
  });
  a.call('schedulePanelPrecalculation');
  assert.equal(S.classif[3], 'best');
  await begin(a); await a.run('panelWarmJob.promise');
  assert.equal(S.classif[3], 'great'); assert.equal(S.counts.w.great, 1);
  assert.equal(S.counts.w.best, 1);
  const doc = a.dom.window.document, row = doc.querySelector('.qbreak [data-category="great"]').closest('.qbreak-row');
  assert.equal(row.querySelector('.ct.left').textContent, '1');
  assert.match(doc.querySelector('.sq-badge').getAttribute('aria-label'), /Great/);
  assert.equal(numbers(S), before); assert.ok(roots.every((root, i) => root === S.bests[i]));
  assert.equal(options.length, 1); assert.equal(options[0].Threads, 1); assert.equal(options[0].Hash, 16);
  assert.equal(searches.length, S.positions.length); assert.ok(searches.every(s => s.count === 2));
  assert.deepEqual(Array.from(searches.find(s => s.index === 2).history.moves), ['e2e4', 'e7e5']);
  const saved = a.store['analysis:' + a.call('currentGameId')];
  assert.ok(saved.bests[2].annotationSearch);
  assert.equal(a.call('canRestoreAnalysis', saved), true);
  // Restore into a fresh game/position array: evidence remains history-bound and avoids new searches.
  a.call('resetLiveEngine'); S.bests = structuredClone(saved.bests); a.call('computeDerived');
  assert.equal(S.classif[3], 'great');
  a.call('schedulePanelPrecalculation'); await begin(a); await a.run('panelWarmJob.promise');
  assert.equal(searches.length, S.positions.length + 1, 'only the unannotated final position needs candidates');
});

test('background searches complete the Advanced only-move figure and refresh the open page once', async t => {
  const a = review(t), S = a.state, doc = a.dom.window.document;
  Object.assign(S.settings, {accuracyDesign: 'phases-modern'});
  a.call('renderAll'); a.call('setAccuracyPage', 2);
  const values = () => [...doc.querySelectorAll('[data-metric=only-moves] .advanced-value')]
    .map(n => [n.querySelector('.acc-stat-value').textContent, n.querySelector('.advanced-detail').textContent]);
  assert.equal(S.gameStats.w.critical, null);
  assert.deepEqual(values(), [['—', 'Needs two analysis lines'], ['—', 'Needs two analysis lines']]);
  fastBackground(a);
  a.replace('createEngine', async () => fakeEngine(async (fen, depth, count) => result(a, S.positions.findIndex(p => p.fen === fen), count)));
  let renders = 0; const renderStats = a.run('renderStats'); a.replace('renderStats', (...args) => { renders++; return renderStats(...args); });
  a.call('schedulePanelPrecalculation'); await begin(a); await a.run('panelWarmJob.promise');
  assert.deepEqual(S.gameStats.w.critical, {found: 1, total: 1, plies: [3]}, 'Nf3 was the only move by four pawns');
  assert.deepEqual(S.gameStats.b.critical, {found: 0, total: 0, plies: []});
  assert.deepEqual(values(), [['100%', '1 of 1 critical decisions · revisit ↗'], ['—', 'No critical decisions']]);
  assert.ok(renders >= 1 && renders <= 2, 'The page refreshes for the figure, not for every search: ' + renders);
});

test('a completed review replaces provisional swings with the largest paired loss', t => {
  const a = review(t), S = a.state;
  const first = S.bests[0];
  // The graph shows the largest change after White's top move. Only Black
  // actually lost expected score against the best choice at the same root.
  S.evals = [{cp: 0}, {cp: 900}, {cp: 900}, {cp: 900}];
  S.bests[0] = null;
  a.call('computeDerived');
  assert.equal(S.calibrated.w.complete, false);
  S.bests[0] = first;
  a.call('computeDerived');
  assert.equal(S.gameStats.b.turningPoint.ply, 2);
  assert.equal(S.gameStats.w.turningPoint, null);
  assert.equal(S.gameStats.b.turningPoint.loss, S.calibrated.b.moves[0].loss);
  S.evals[2] = {mate: -2}; // Separate search still sees a mate for Black.
  S.bests[1].score = {mate: 2};
  a.call('computeDerived');
  assert.equal(S.annotationEvidence[2].best.mate, 2);
  assert.equal(S.annotationEvidence[2].played.mate, undefined);
  S.bests[1].bestmove = 'e7e5';
  a.call('computeDerived');
  assert.equal(S.gameStats.b.turningPoint, null, 'No stale turning point after reanalysis');
});

test('Great and Only moves found agree on clear alternatives and use the selected annotation curve', t => {
  const a = review(t), S = a.state;
  for (const i of [0, 1, 2]) S.bests[i].lines = result(a, i).lines;
  const [first, second] = S.bests[2].lines;
  first.score.cp = 1000; second.score.cp = 500;
  a.call('computeDerived');
  assert.equal(S.gameStats.w.critical.total, 0);
  assert.equal(S.classif[3], 'best');
  first.score.cp = 60; second.score.cp = 0;
  a.call('computeDerived');
  assert.equal(S.gameStats.w.critical.total, 0);
  assert.equal(S.classif[3], 'best');
  for (const root of S.bests) Object.assign(root.calibration, {build: 'sf19lite', nodes: 20000});
  a.call('computeDerived');
  assert.equal(S.gameStats.w.critical.found, 1);
  assert.equal(S.classif[3], 'great');
});

test('analysis-line changes keep scoring evidence and results available without restarting the batch', async t => {
  const a = review(t), S = a.state, key = a.call('analysisSettingsKey'), before = numbers(S);
  let restarts = 0; a.replace('scheduleReanalyze', () => restarts++);
  a.replace('renderEngineCurrent', () => {}); a.replace('schedulePanelPrecalculation', () => {});
  for (const count of [1, 3, 2]) {
    await a.call('setEngineSetting', 'classifyLines', count);
    assert.equal(a.call('analysisSettingsKey'), key); assert.equal(numbers(S), before);
  }
  S.analyzing = true; await a.call('setEngineSetting', 'classifyLines', 3);
  assert.equal(restarts, 0); assert.equal(S.analyzing, true); assert.equal(a.store.settings.classifyLines, 3);
});

test('bounded, shallow, mixed-depth, illegal and stale alternatives cannot upgrade a category', t => {
  const a = review(t), S = a.state, key = a.call('panelContextKey', 2);
  for (const edit of [r => r.lines[1].bound = 'upperbound', r => r.lines[1].depth--,
    r => r.lines.forEach(l => l.depth--), r => r.lines[1].pv = 'd2d5', r => r.lines[1].pv = r.bestmove]) {
    const candidate = result(a, 2); edit(candidate);
    assert.equal(a.call('rememberAnnotationSearch', 2, key, 2, candidate), false);
    assert.equal(S.classif[3], 'best');
  }
  a.call('rememberAnnotationSearch', 2, key, 2, result(a, 2)); assert.equal(S.classif[3], 'great');
  S.settings.engineDepth++; a.call('computeDerived'); assert.equal(S.classif[3], 'best');
});

test('background scheduling waits, gives searches a proportional rest, and suspends for foreground activity', async t => {
  const a = review(t), S = a.state, rest = deferred(), delays = [];
  let searches = 0;
  a.replace('waitForBackgroundAnalysis', async (job, delay) => { delays.push(delay); return rest.promise; });
  a.replace('createEngine', async () => fakeEngine(async fen => { searches++; return result(a, S.positions.findIndex(p => p.fen === fen)); }));
  a.call('schedulePanelPrecalculation'); await begin(a);
  assert.equal(searches, 0); assert.equal(delays[0], 500);
  a.call('stopPanelPrecalculation'); rest.resolve(false); await settle();
  a.replace('waitForBackgroundAnalysis', async (job, delay) => {
    delays.push(delay); if (searches) { job.cancelled = true; return false; } return true;
  });
  a.call('schedulePanelPrecalculation'); await begin(a); await a.run('panelWarmJob.promise');
  assert.equal(searches, 1); assert.ok(delays.at(-1) >= 250);
  for (const field of ['analysisMode', 'bestWalking', 'lineWalking']) {
    S[field] = true; assert.equal(a.call('backgroundAnalysisBusy'), true); S[field] = false;
  }
  Object.defineProperty(a.dom.window.document, 'hidden', {configurable: true, value: true});
  assert.equal(a.call('backgroundAnalysisBusy'), true);
});

test('navigation interrupts a running background search and its partial result cannot change categories', async t => {
  const a = review(t), S = a.state, ready = deferred(), stopped = deferred();
  let stops = 0, searches = 0; S.idx = 2;
  const engine = fakeEngine(async () => { searches++; return ready.promise; });
  engine.stop = () => { stops++; };
  a.replace('createEngine', async () => engine);
  a.replace('waitForBackgroundAnalysis', async () => searches ? stopped.promise : true);
  a.call('schedulePanelPrecalculation'); await begin(a);
  assert.equal(searches, 1);
  a.dom.window.document.dispatchEvent(new a.dom.window.KeyboardEvent('keydown', {key: 'Shift', bubbles: true}));
  assert.equal(stops, 1); assert.equal(a.call('backgroundAnalysisBusy'), true);
  ready.resolve(result(a, 2)); await settle();
  assert.equal(S.bests[2].annotationSearch, undefined); assert.equal(S.classif[3], 'best');
  a.call('stopPanelPrecalculation'); stopped.resolve(false);
});

test('hidden reviews do not start a worker; searches resume once visible and rest for three times their duration', async t => {
  const a = review(t), S = a.state, visible = deferred(), resting = deferred();
  let workers = 0, searches = 0, waits = 0;
  Object.defineProperty(a.dom.window.document, 'hidden', {configurable: true, value: true});
  a.context.__backgroundClock = 1000;
  a.run('Date.now = () => __backgroundClock');
  a.replace('createEngine', async () => {
    workers++;
    return fakeEngine(async fen => { searches++; a.context.__backgroundClock += 200; return result(a, S.positions.findIndex(p => p.fen === fen)); });
  });
  a.replace('waitForBackgroundAnalysis', async (job, delay) => {
    if (++waits === 1) return true;
    if (waits === 2) return visible.promise;
    assert.equal(delay, 600, 'a 200 ms search must rest for 600 ms');
    return resting.promise;
  });
  a.call('schedulePanelPrecalculation'); await begin(a);
  assert.equal(workers, 0); assert.equal(searches, 0);
  Object.defineProperty(a.dom.window.document, 'hidden', {configurable: true, value: false});
  visible.resolve(true); await settle();
  assert.equal(workers, 1); assert.equal(searches, 1);
  a.call('stopPanelPrecalculation'); resting.resolve(false);
});

test('switching games or restarting analysis discards pending background results', async t => {
  const a = review(t), S = a.state, ready = deferred(); S.idx = 2;
  fastBackground(a); const engine = fakeEngine(() => ready.promise);
  a.replace('createEngine', async () => engine);
  a.call('schedulePanelPrecalculation'); await begin(a); const pending = a.run('panelWarmJob.promise');
  a.call('resetLiveEngine'); const original = S.bests[2], stale = result(a, 2);
  loadGame(a, '1. d4 d5'); ready.resolve(stale); await pending;
  assert.equal(original.annotationSearch, undefined); assert.equal(engine.dead, true);
  assert.equal(a.run('panelLineCache.size'), 0);
});

test('the first completed review already includes Great and reuses valid alternatives', async t => {
  const a = review(t, {enginePath:'nnue', classifyLines:2, engineLines:2, engineWorkers:2}), S = a.state;
  const before = numbers(S), gate = deferred(), waiting = deferred(), searches = [], saves = [];
  S.analyzedSettingsKey = a.call('analysisSettingsKey');
  a.replace('createEngine', async () => ({...fakeEngine(async (_fen, depth, count, history) => {
    const index = history.moves.length;
    searches.push(index);
    if (index === 2) { waiting.resolve(); await gate.promise; }
    return result(a, index, count);
  }), buildKey:'nnue'}));
  a.replace('analyseCalibratedPosition', () => { throw Error('Must reuse the calibrated scores'); });
  a.replace('requestPanelLines', () => {});
  a.replace('saveToLibrary', () => { saves.push([S.analyzing, S.classif[3], S.counts.w.great]); });
  const running = a.call('startAnalysis', {preserveCompleted:true});
  await waiting.promise;
  assert.equal(S.analyzing, true);
  assert.ok(a.call('reviewCompleted') < S.total);
  assert.equal(saves.length, 0);
  gate.resolve(); await running;
  assert.equal(S.analysisError, null);
  assert.deepEqual(saves, [[false, 'great', 1]]);
  assert.equal(numbers(S), before);
  assert.deepEqual(searches.sort(), [0,1,2,3]);
  assert.equal(a.call('missingReviewLines', 2).length, 0);
  S.bests[0].annotationSearch.result.lines[1] = null;
  S.bests[1].annotationSearch.key = 'old settings';
  assert.deepEqual([...a.call('missingReviewLines', 2)], [0,1]);
});

test('incomplete alternatives cannot publish a finished review', async t => {
  const a = review(t, {enginePath:'nnue', classifyLines:2, engineWorkers:1}), S = a.state;
  S.analyzedSettingsKey = a.call('analysisSettingsKey');
  a.replace('requestPanelLines', () => {});
  a.replace('createEngine', async () => ({...fakeEngine(async () => result(a, 0, 1)), buildKey:'nnue'}));
  let saved = false;
  a.replace('saveToLibrary', () => { saved = true; });
  await a.call('startAnalysis', {preserveCompleted:true});
  assert.equal(saved, false);
  assert.ok(S.analysisError);
  assert.equal(S.analyzing, false);
});

for (const change of ['three lines', 'one line', 'new game', 'switch engine']) {
  test('pending candidates respect a change to ' + change, async t => {
    const a = review(t, {enginePath:'nnue', classifyLines:2, engineLines:2, engineWorkers:1}), S = a.state;
    S.analyzedSettingsKey = a.call('analysisSettingsKey');
    const gate = deferred(), waiting = deferred(), saved = [];
    a.replace('createEngine', async () => ({...fakeEngine(async (_fen, _depth, count, history) => {
      waiting.resolve(); await gate.promise;
      return result(a, history.moves.length, count);
    }), buildKey:'nnue'}));
    a.replace('requestPanelLines', () => {});
    a.replace('schedulePanelPrecalculation', () => {});
    a.replace('saveToLibrary', () => { saved.push(S.settings.classifyLines); });
    const running = a.call('startAnalysis', {preserveCompleted:true});
    await waiting.promise;
    assert.equal(a.call('analysisProgressText'), 'Analyzing … 4/8');
    if (change === 'new game') S.batchGen++;
    else if (change === 'switch engine') S.settings.enginePath = 'sf19lite';
    else await a.call('setEngineSetting', 'classifyLines', change === 'three lines' ? 3 : 1);
    gate.resolve(); await running;
    if (change === 'three lines') {
      assert.deepEqual(saved, [3]);
      assert.ok(S.bests.every(root => root.annotationSearch?.count === 3));
    } else {
      assert.deepEqual(saved, change === 'one line' ? [1] : []);
      assert.ok(S.bests.every(root => !root.annotationSearch));
    }
  });
}

test('reopening a partial review searches just the missing alternatives, once', async t => {
  const a = review(t, {enginePath:'nnue', classifyLines:2, engineLines:2}), S = a.state;
  const searches = [], complete = deferred();
  for (const i of [0,1,3]) assert.ok(a.call('rememberAnnotationSearch', i, a.call('panelContextKey', i), 2, result(a, i), false));
  const saved = {pgn:S.pgn, settingsKey:a.call('analysisSettingsKey'), engineBuild:'nnue',
    bests:structuredClone(S.bests), evals:structuredClone(S.evals)};
  a.replace('analyseCalibratedPosition', () => { throw Error('Must retain existing scores'); });
  a.replace('createEngine', async () => ({...fakeEngine(async (_fen, _depth, count, history) => {
    searches.push(history.moves.length);
    return result(a, history.moves.length, count);
  }), buildKey:'nnue'}));
  a.replace('requestPanelLines', () => {});
  a.replace('saveToLibrary', () => { complete.resolve(); });
  await a.call('applyGame', {pgn:saved.pgn, meta:{gameId:'partial'}, analysis:saved});
  await complete.promise;
  assert.equal(S.restoredAnalysis, true);
  assert.deepEqual(searches, [2]);
  assert.equal(S.classif[3], 'great');
  assert.equal(S.analyzing, false);
});

test('a reduced skill choice outside the ranked lines leaves scoring and full-strength checks intact', t => {
  const a = review(t), S = a.state, before = numbers(S);
  const candidate = result(a, 2);
  candidate.bestmove = 'd2d4';
  assert.ok(candidate.lines.every(line => line.pv !== candidate.bestmove));
  assert.equal(a.call('rememberAnnotationSearch', 2, a.call('panelContextKey', 2), 2, candidate, false), false);
  S.settings.engineSkill = 5;
  const key = a.call('panelContextKey', 2);
  assert.equal(a.call('rememberAnnotationSearch', 2, key, 2, {...candidate, bestmove:'e2e8'}, false), false);
  assert.equal(a.call('rememberAnnotationSearch', 2, key, 2, candidate, false), true);
  assert.equal(candidate.bestmove, 'd2d4');
  assert.equal(S.bests[2].annotationSearch.result.skillMove, 'd2d4');
  assert.equal(S.bests[2].annotationSearch.result.bestmove, 'g1f3');
  assert.equal(numbers(S), before);
  assert.ok(!a.call('missingReviewLines', 2).includes(2));
});

function progressive(t) {
  const a = review(t, {enginePath:'sf19lite', classifyLines:2, engineLines:2, engineWorkers:1, accuracyDesign:'phases-modern'});
  const S = a.state;
  S.activeEngineBuild = 'sf19lite';
  S.bests.forEach((root, i) => {
    root.calibration = {build:'sf19lite', version:a.context.__publicCalibration.version, nodes:20000};
    root.lines = result(a, i, 1).lines;
  });
  fastBackground(a);
  a.call('computeDerived');
  S.analyzedSettingsKey = a.call('analysisSettingsKey');
  a.replace('analyseCalibratedPosition', () => { throw Error('Must retain existing scores'); });
  a.replace('saveToLibrary', () => {});
  a.originalRequest = a.run('requestPanelLines');
  a.replace('requestPanelLines', () => {});
  return a;
}
function privateWorker(a, respond) {
  a.replace('createEngine', async () => ({...fakeEngine((_fen, depth, count, history, _, config) =>
    respond(history.moves.length, depth, count, config)), buildKey:'sf19lite'}));
}

test('interactive SF19 releases scores before checking Great, with no automatic full pass', async t => {
  const a = progressive(t), S = a.state, before = numbers(S), gate = deferred(), calls = [], saves = [];
  privateWorker(a, (i, depth, count, config) => {
    calls.push([i, depth, count, config.cold]); return gate.promise;
  });
  a.replace('saveToLibrary', () => saves.push(S.classif[3]));
  await a.call('startAnalysis', {preserveCompleted:true});
  await begin(a);
  assert.equal(S.analyzing, false);
  assert.deepEqual(saves, ['best']);
  assert.deepEqual(calls, [[2, S.settings.engineDepth, 2, true]]);
  const doc = a.dom.window.document;
  assert.equal(doc.querySelector('[data-great-side=w]').textContent, '…');
  assert.equal(doc.querySelector('[data-great-side=b]').textContent, '0');
  assert.equal(doc.querySelector('#accuracy-tab-1').title, 'Checking Great moves…');
  gate.resolve(result(a, 2)); await a.run('panelWarmJob.promise');
  assert.equal(doc.querySelector('[data-great-side=w]').textContent, '1');
  assert.equal(doc.querySelector('#accuracy-tab-1').title, '');
  assert.equal(saves.at(-1), 'great');
  assert.equal(numbers(S), before);
  assert.equal(calls.length, 1);
});

test('SF19 partial saves reopen without re-running scores or unrelated lines', async t => {
  const a = progressive(t), S = a.state, searches = [];
  privateWorker(a, i => { searches.push(i); return result(a, i); });
  const reopen = async () => {
    const saved = {pgn:S.pgn, settingsKey:a.call('analysisSettingsKey'), engineBuild:'sf19lite',
      bests:structuredClone(S.bests), evals:structuredClone(S.evals)};
    await a.call('applyGame', {pgn:saved.pgn, meta:{gameId:'progressive'}, analysis:saved});
    assert.equal(S.restoredAnalysis, true);
    assert.equal(S.analyzing, false);
    await begin(a); await a.run('panelWarmJob?.promise');
  };
  await reopen(); await reopen();
  assert.equal(S.classif[3], 'great');
  assert.deepEqual(searches, [2]);
  assert.equal(a.call('cachedPanelLines', 2).count, 2);
  assert.equal(a.call('missingReviewLines', 2).length, 3);
});

test('an incomplete candidate offers retry and never certifies a zero or a Great', async t => {
  const a = progressive(t), S = a.state;
  privateWorker(a, i => result(a, i, 1));
  a.call('schedulePanelPrecalculation'); await begin(a); await a.run('panelWarmJob.promise');
  const retry = a.dom.window.document.querySelector('[data-retry-great]');
  assert.equal(retry.title, 'Retry');
  assert.equal(S.classif[3], 'best');
  assert.equal(S.bests[2].annotationSearch, undefined);
  privateWorker(a, i => result(a, i));
  retry.click(); await begin(a); await a.run('panelWarmJob.promise');
  assert.equal(S.classif[3], 'great');
  assert.equal(a.dom.window.document.querySelector('[data-retry-great]'), null);
});

test('Advanced fills only on request, supports cancel and resumes missing positions', async t => {
  const a = progressive(t), S = a.state, searches = [], before = numbers(S), gate = deferred();
  privateWorker(a, i => { searches.push(i); return i === 1 ? gate.promise : result(a, i); });
  a.call('schedulePanelPrecalculation'); await begin(a); await a.run('panelWarmJob.promise');
  a.call('setAccuracyPage', 2);
  const control = () => a.dom.window.document.querySelector('.advanced-calculate');
  assert.equal(control().textContent, 'Calculate');
  assert.deepEqual(searches, [2]);
  control().click(); await begin(a);
  const running = a.run('panelWarmJob.promise');
  assert.match(control().textContent, /Cancel.*1\/3/);
  control().click(); gate.resolve(result(a, 1)); await running;
  assert.ok(!S.bests[1].annotationSearch);
  assert.ok(!S.gameStats.w.critical || !S.gameStats.b.critical);
  control().click(); await begin(a); await a.run('panelWarmJob.promise');
  assert.deepEqual(searches, [2,0,1,1,3]);
  assert.equal(control(), null);
  assert.equal(S.gameStats.w.critical.found, 1);
  assert.equal(S.gameStats.b.critical.total, 0);
  assert.equal(numbers(S), before);
});

test('leaving two lines while a Great is pending rejects obsolete work', async t => {
  const a = progressive(t), S = a.state, gate = deferred();
  privateWorker(a, () => gate.promise);
  a.call('schedulePanelPrecalculation'); await begin(a);
  const pending = a.run('panelWarmJob.promise');
  await a.call('setEngineSetting', 'classifyLines', 1);
  gate.resolve(result(a, 2)); await pending;
  assert.equal(S.classif[3], 'best');
  assert.equal(S.bests[2].annotationSearch, undefined);
  assert.equal(a.dom.window.document.querySelector('.checking-great'), null);
});

test('SF19 navigation caches exact cold lines and avoids updating the library for each position', async t => {
  const a = progressive(t), S = a.state, calls = [], saves = [];
  a.replace('schedulePanelPrecalculation', () => {});
  a.replace('saveToLibrary', () => saves.push(S.classif[3]));
  a.replace('ensureLiveEngine', async () => fakeEngine(async (_fen, _depth, n, history, _, config) => {
    const i = history.moves.length;
    calls.push([i, n, config.cold]);
    return result(a, i);
  }));
  for (const i of [1, 0, 1, 2, 0]) {
    S.idx = i;
    await a.originalRequest();
    assert.equal(a.call('cachedPanelLines').count, 2);
  }
  assert.deepEqual(calls, [[1,2,true],[0,2,true],[2,2,true]]);
  assert.deepEqual(saves, ['great']);
});

test('bulk imports and three-line SF19 batches finish the full candidate pass', async t => {
  for (const count of [2,3]) {
    const a = progressive(t), S = a.state, calls = [];
    if (count === 2) a.run('libraryImport = {running:()=>true, follow:()=>null, analysisDone:()=>{}}');
    S.settings.engineLines = S.settings.classifyLines = count;
    privateWorker(a, (i, depth, lines) => { calls.push(i); return result(a, i, lines); });
    await a.call('startAnalysis', {preserveCompleted:true});
    assert.deepEqual(calls, [0,1,2,3]);
    assert.equal(S.classif[3], 'great');
  }
});
