import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {app, loadGame, branch, fakeEngine, deferred, settle} from './helpers/app.mjs';

const pgn = (fen, moves) => `[SetUp "1"]\n[FEN "${fen}"]\n\n${moves} *`;
const crowded = 'rnb2r1k/pp1n2pp/2p4N/1p1Qp3/q1P1PpB1/2P2P2/PP1B2P1/1K1R2N1 w - - 0 1';

test('a material save must actually survive a check evasion, including a promotion', t => {
  const a = app(t);
  // E323 and E338 synthetic controls. The alternative bxa3 opens d4-a1.
  for (const [piece, safe] of [['q', false], ['r', true]]) {
    const c = new Chess(`8/8/8/8/1pk${piece}4/n3b3/1PK5/R7 w - - 1 2`);
    assert.deepEqual(c.moves().sort(), ['Rxa3','bxa3'].sort());
    assert.equal(a.call('couldBeSaved', c, 'a1', 'w'), safe);
    assert.equal(a.call('isSacrifice', c.move('Rxa3')), safe);
  }
  const check = new Chess('2qbb1n1/3Pp2p/4R2p/5p1K/8/6k1/8/8 w - - 0 2');
  assert.equal(a.call('couldBeSaved', check, 'e6', 'w'), true);
  check.move('dxe8=Q'); check.move('Qxe6');
  assert.equal(check.get('e8').type, 'q');
});

test('moving one forked knight cannot sacrifice the other unless both could be saved', t => {
  const a = app(t);
  for (const [start, voluntary] of [['6nk/3p4', false], ['6n1/3p3k', true]]) {
    const S = loadGame(a, pgn(start + '/8/8/2N1N3/8/8/1K6 b - - 0 1', '1... d5 2. Ncd2'));
    const c = new Chess(S.positions[1].fen);
    assert.equal(c.moves().includes('Ng5+'), voluntary);
    a.call('computeDerived');
    assert.equal(S.classif[2] === 'brilliant', voluntary);
    const v = branch(a, 1); a.call('classifyVariationMoves');
    assert.equal(v.positions[1].classif === 'brilliant', voluntary);
  }
});

test('the refund cutoff proves the crowded queen sacrifice inside the original budget', t => {
  const a = app(t), c = new Chess(crowded);
  const move = c.move('Qg8+');
  assert.deepEqual(c.moves(), ['Rxg8']);
  c.move('Rxg8');
  assert.ok(c.moves().includes('Nf7#'));
  assert.equal(a.call('isSacrifice', move), true);
  const budget = {nodes:0, maxNodes:512};
  assert.ok(a.call('shortCaptureGain', c, 3, budget, 8, 9) < 9);
  assert.ok(budget.nodes < 512);
  // A bound must not pollute a later exact query, even with a shared memo.
  assert.equal(a.call('shortCaptureGain', c, 3, budget), 0);
});

const line = (pv, score, multipv = 1) => ({pv, score, multipv, depth:16, bound:'exact'});
const result = (bestmove, score, second) => ({bestmove, score, lines:[line(bestmove, score), ...second ? [second] : []]});
// Synthetic paired scores isolate the annotation pass from actual engine playing strength.
function setup(t, {cp=0, black=false, mate=false}={}) {
  const a = app(t);
  const fen = mate ? crowded : black ? 'k2q4/8/8/8/8/4P3/8/7K b - - 0 1' : '7k/8/4p3/8/8/8/8/K2Q4 w - - 0 1';
  const S = loadGame(a, pgn(fen, mate ? '1. Qg8+' : black ? '1... Qd4' : '1. Qd5'));
  S.settings.engineLines = S.settings.classifyLines = 1;
  S.activeEngineBuild = S.settings.enginePath = 'sf19lite';
  S.settings.engineDepth = 16;
  const played = mate ? 'd5g8' : black ? 'd8d4' : 'd1d5';
  const top = cp ? black ? 'd8e8' : 'd1e1' : played;
  const score = mate ? {mate:2} : {cp:0};
  S.bests[0] = {...result(top, score), playedScore:cp ? {cp} : score,
    calibration:{build:'sf19lite', nodes:20000, version:a.context.__publicCalibration.version}};
  a.call('computeDerived'); a.call('buildUI'); a.call('buildBoard');
  a.replace('waitForBackgroundAnalysis', async job => !job.cancelled);
  a.replace('backgroundAnalysisBusy', () => false);
  t.after(() => a.call('stopPanelPrecalculation'));
  return {a, S, top, played};
}
async function start(a, analyse) {
  const engine = {...fakeEngine(analyse), identity:'Stockfish 19 Lite', buildKey:'sf19lite'};
  a.replace('createEngine', async opts => {assert.equal(opts.Hash, 32); assert.equal(opts['Skill Level'], 20); return engine;});
  a.call('schedulePanelPrecalculation');
  await new Promise(resolve => setTimeout(resolve, 0));
  return engine;
}

for (const black of [false,true]) test('SF19 can recover a close miss with an exact pair for ' + (black?'Black':'White'), async t => {
  const {a,S,top,played} = setup(t, {cp:-30, black});
  assert.equal(S.classif[1], 'good');
  assert.deepEqual([...S.offerChecks], [0]);
  const original = JSON.stringify([S.evals, S.bests[0], S.acc, S.calibrated]);
  let calls = 0;
  await start(a, async (fen, depth, count, history, progress, options) => {
    assert.equal(fen, S.positions[0].fen);
    assert.equal(history.initialFen, fen);
    assert.equal(count, 1);
    assert.equal(options.cold && options.requireExact, true);
    assert.equal(options.budget.kind, 'nodes'); assert.equal(options.budget.value, 200000);
    assert.equal(options.searchMove, calls++ ? played : undefined);
    return result(options.searchMove || top, {cp:options.searchMove ? -5 : 0});
  });
  await a.run('panelWarmJob.promise'); await settle();
  assert.equal(calls, 2);
  assert.equal(S.classif[1], 'brilliant');
  const {offerSearch, ...root} = S.bests[0];
  assert.equal(JSON.stringify([S.evals, root, S.acc, S.calibrated]), original);
  assert.equal(S.annotationEvidence[1].played.cp, -30);
  assert.equal(a.store.library[0].brilliants[0].ply, 1);
  for (const rating of [500, 2200, undefined]) {
    S.players[S.positions[1].color].rating = rating;
    a.call('computeDerived'); assert.equal(S.classif[1], 'brilliant');
    assert.equal(S.offerChecks.length, 0);
  }
  const v = branch(a); a.call('classifyVariationMoves');
  assert.equal(v.positions[1].classif, 'brilliant');
  for (const change of [r=>r.key+='x', r=>r.played.bound='upperbound', r=>r.best.depth=0,
    r=>r.played.pv=top, r=>r.played.score={mate:0}, r=>r.bestmove=r.best.pv='a1a1']) {
    S.bests[0].offerSearch = structuredClone(offerSearch);
    change(S.bests[0].offerSearch);
    a.call('computeDerived');
    assert.equal(S.classif[1], 'good');
    assert.deepEqual([...S.offerChecks], [0]);
  }
});

test('SF19 withholds an unsound top offer and reuses the negative finding on restore', async t => {
  const {a,S,played} = setup(t);
  assert.equal(S.classif[1], 'best');
  await start(a, async () => result(played, {cp:-51}));
  await a.run('panelWarmJob.promise'); await settle();
  assert.equal(S.classif[1], 'best');
  const saved = a.store['analysis:' + a.call('currentGameId')];
  assert.equal(saved.bests[0].offerSearch.played.score.cp, -51);
  a.call('resetLiveEngine');
  S.bests = structuredClone(saved.bests); S._sacCache=[];
  a.call('computeDerived'); a.call('schedulePanelPrecalculation');
  assert.equal(a.run('panelWarmJob'), null);
  assert.equal(S.classif[1], 'best');
});

for (const [cp, expected] of [[-470,'brilliant'], [700,'best']]) test('SF19 still checks a decisive alternative at ' + cp, async t => {
  const {a,S,played} = setup(t, {mate:true});
  const counts = [];
  await start(a, async (fen,depth,count) => {
    counts.push(count);
    return result(played, {mate:2}, count===2 ? line('h6f7', {cp}, 2) : null);
  });
  await a.run('panelWarmJob.promise');
  assert.deepEqual(counts, [1,2]);
  assert.equal(S.classif[1], expected);
  assert.equal(S.offerChecks.length + S.brilliantChecks.length, 0);
  assert.equal(a.run('panelLineCache.size'), 0);
});

test('interrupting the first SF19 check discards it before a restricted search and retries', async t => {
  const {a,S,played} = setup(t), pending = deferred();
  let calls=0;
  await start(a, async () => ++calls===1 ? pending.promise : result(played, {cp:0}));
  a.call('pauseBackgroundAnalysis');
  pending.resolve(result('d1e1', {cp:100}));
  await a.run('panelWarmJob.promise');
  assert.equal(calls, 2);
  assert.equal(S.classif[1], 'brilliant');
});

test('a cancelled SF19 search never publishes to the next game', async t => {
  const {a,S,played} = setup(t), pending = deferred(), root = S.bests[0];
  await start(a, () => pending.promise);
  const task = a.run('panelWarmJob.promise');
  a.call('resetLiveEngine'); loadGame(a, '1. e4');
  pending.resolve(result(played, {cp:0})); await task;
  assert.equal(root.offerSearch, undefined);
  assert.equal(S.bests[0].offerSearch, undefined);
});

test('a clear mistake does not launch a deeper check', t => {
  const {a,S} = setup(t, {cp:-70});
  assert.equal(S.offerChecks.length, 0);
  a.call('schedulePanelPrecalculation');
  assert.equal(a.run('panelWarmJob'), null);
});
test('the Quality counter shows work in progress, then resolves even on a rejection', async t => {
  const {a,S,played} = setup(t), pending = deferred();
  a.call('setAccuracyPage', 1);
  const counter = () => a.dom.window.document.querySelector('[data-offer-side=w]');
  await start(a, () => pending.promise);
  assert.equal(counter().getAttribute('aria-busy'), 'true');
  assert.equal(counter().textContent, '…');
  pending.resolve(result(played, {cp:-100}));
  await a.run('panelWarmJob.promise');
  assert.equal(S.classif[1], 'best');
  assert.equal(counter().hasAttribute('aria-busy'), false);
  assert.equal(counter().textContent, '0');
});

test('restoring an obsolete fork award updates the collection without rewriting saved analysis', async t => {
  const a = app(t);
  const S = loadGame(a, pgn('6nk/3p4/8/8/2N1N3/8/8/1K6 b - - 0 1','1... d5 2. Ncd2'));
  S.meta = {gameId:'fork'};
  S.settings.engineLines = S.settings.classifyLines = 1;
  S.activeEngineBuild = S.settings.enginePath = 'sf19lite';
  for (const [i, move] of ['d7d5','c4d2'].entries()) {
    S.bests[i] = {...result(move,{cp:0}), playedScore:{cp:0},
      calibration:{build:'sf19lite', nodes:20000, version:a.context.__publicCalibration.version}};
  }
  a.call('computeDerived'); a.call('buildUI');
  S.classif[2]='brilliant';
  await a.call('saveToLibrary');
  const analysis = a.store['analysis:fork'], rec = a.store.library[0];
  assert.equal(rec.brilliants.length, 1);
  a.store.library[0].fav = true;
  await a.call('applyGame', {pgn:S.pgn,meta:S.meta,source:'library',analysis});
  await a.run('_libraryWriteQueue');
  assert.equal(S.restoredAnalysis, true);
  assert.equal(S.classif[2], 'best');
  assert.equal(a.store.library[0].brilliants.length, 0);
  assert.notEqual(a.store.library[0].buttonSummary.insights.w?.kind, 'brilliant');
  assert.equal(a.store.library[0].savedAt, rec.savedAt);
  assert.equal(a.store.library[0].fav, true);
  assert.equal(a.store['analysis:fork'], analysis);
});

test('a bulk import waits for the candidate and saves the completed award', async t => {
  const {a,S,played} = setup(t), pending = deferred();
  a.run('libraryImport = {running: () => true}');
  await start(a, () => pending.promise);
  const saved = a.call('saveImportedReview', a.call('saveToLibrary'));
  await settle();
  assert.equal(a.store.library[0].brilliants.length, 0);
  pending.resolve(result(played, {cp:0}));
  assert.equal(await saved, true);
  assert.equal(S.classif[1], 'brilliant');
  assert.equal(a.store.library[0].brilliants.length, 1);
});

test('a failed deeper check keeps the ordinary label and can retry on navigation', async t => {
  const {a,S,played} = setup(t);
  await start(a, async () => { throw Error('engine timeout'); });
  await a.run('panelWarmJob.promise');
  assert.equal(S.classif[1], 'best');
  assert.equal(S.bests[0].offerSearch, undefined);
  await start(a, async () => result(played, {cp:0}));
  await a.run('panelWarmJob.promise');
  assert.equal(S.classif[1], 'brilliant');
});
