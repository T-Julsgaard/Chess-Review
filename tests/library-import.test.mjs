import test from 'node:test';
import assert from 'node:assert/strict';
import {app, loadGame, fakeEngine, deferred} from './helpers/app.mjs';
import {formatDuration, approx, estimateMs, recordSpeed, workerMs, workerSpeed, guessWorkerMs, speedKey, createRate, recentGames,
  libraryIds, importPayload, suggestedAccount, pliesOf, rangeSince, rangeById, GAME_OVERHEAD_MS, SPEED_STORE_KEY, IMPORT_STORE_KEY} from '../lib/library-import.js';
import {monthStart} from '../lib/review-archive-source.js';
import {inferredPlayer, PLAYER_HISTORY_KEY} from '../lib/player-history.js';
import {LIBRARY_LIMIT} from '../lib/library-capacity.js';

const tick = () => new Promise(resolve => setImmediate(resolve));
async function until(check, label, ms = 8000) {
  for (const end = Date.now() + ms; Date.now() < end;) { if (check()) return; await tick(); }
  assert.fail('Timed out waiting for ' + label);
}
const row = (id, date, moves = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6', white = 'River', black = 'Opponent' + id) => ({
  pgn: `[White "${white}"]\n[Black "${black}"]\n[Result "1-0"]\n\n${moves} 1-0`, white, black, result: 'w', date, speed: 'blitz',
  meta: {gameId: String(id), url: 'https://www.chess.com/game/live/' + id, timeClass: 'blitz', endTime: date}});

test('durations read as whole minutes and hours', () => {
  assert.equal(formatDuration(20000), 'under a minute');
  assert.equal(formatDuration(4 * 60000 + 10000), '4 min');
  assert.equal(formatDuration(60 * 60000), '1 h');
  assert.equal(formatDuration(80 * 60000), '1 h 20 min');
  assert.equal(approx(20000), '< 1 min');
  assert.equal(approx(6 * 60000), '≈ 6 min');
});

test('the estimate covers every position, the engine pool and per-game loading', () => {
  assert.equal(estimateMs({games: 0, plies: 0, msPerWorker: 1000, workers: 2}), 0);
  // 2 games of 40 plies: 82 positions at 1 s over 2 workers, plus loading each game.
  assert.equal(estimateMs({games: 2, plies: 80, msPerWorker: 1000, workers: 2}), 41000 + 2 * GAME_OVERHEAD_MS);
  assert.ok(guessWorkerMs({engineDepth: 20}) > guessWorkerMs({engineDepth: 16}));
  assert.ok(guessWorkerMs({enginePath: 'sf19lite', engineDepth: 30}) < guessWorkerMs({engineDepth: 16}));
});

test('measured speeds are kept per engine budget and smoothed between reviews', () => {
  const settings = {enginePath: 'nnue', engineDepth: 16};
  let speeds = recordSpeed({}, settings, {positions: 4, ms: 9000, workers: 1}, 1);
  assert.deepEqual(speeds, {}, 'tiny runs are ignored');
  speeds = recordSpeed(speeds, settings, {positions: 80, ms: 40000, workers: 2}, 1);
  assert.equal(workerMs(speeds, settings), 1000);
  speeds = recordSpeed(speeds, settings, {positions: 80, ms: 80000, workers: 2}, 2);
  assert.equal(workerMs(speeds, settings), 1400);
  assert.equal(workerMs(speeds, {enginePath: 'sf19lite'}), guessWorkerMs({enginePath: 'sf19lite'}));
  // Another depth of the same engine scales from the nearest measured one.
  speeds = recordSpeed(speeds, {enginePath: 'nnue', engineDepth: 12}, {positions: 80, ms: 16000, workers: 1}, 3);
  assert.deepEqual(workerSpeed(speeds, {enginePath: 'nnue', engineDepth: 13}), {ms: Math.round(200 * 1.45), source: 'scaled'});
  assert.deepEqual(workerSpeed(speeds, {enginePath: 'nnue', engineDepth: 16}), {ms: 1400, source: 'measured'});
  assert.equal(workerSpeed({}, {engineDepth: 20}).source, 'guess');
  assert.equal(speedKey({enginePath: 'sf19lite', engineDepth: 8}), speedKey({enginePath: 'sf19lite', engineDepth: 22}));
});

test('the live rate starts from the guess and moves toward what this computer does', () => {
  const rate = createRate(500);
  assert.equal(rate.perPosition(), 500);
  assert.equal(rate.perPosition(0, 5000), 500, 'engine start-up alone does not count');
  rate.finish(80, 80 * 1500);
  assert.ok(rate.perPosition() > 1000 && rate.perPosition() < 1500);
});

test('recent games are newest first across months and skip reviewed and repeated games', async () => {
  const now = new Date(Date.UTC(2026, 11, 3)), asked = [];
  const months = {
    [monthStart(now).getTime()]: [row(3, 300), row(1, 100), row(2, 200)],
    [monthStart(now, -1).getTime()]: [row(0, 50), row(3, 300)],
  };
  const loadMonth = async (month, _signal, publish) => { asked.push(month.getTime()); publish(months[month.getTime()] || []); };
  const games = await recentGames(loadMonth, {count: 3, now, skip: game => game.meta.gameId === '2'});
  assert.deepEqual(games.map(game => game.meta.gameId), ['3', '1', '0']);
  assert.equal(asked.length, 2);
  const few = await recentGames(loadMonth, {count: 10, now, maxEmpty: 2});
  assert.deepEqual(few.map(game => game.meta.gameId), ['3', '2', '1', '0']);
  assert.equal(asked.length, 2 + 4, 'two quiet months end the search');
  // A period keeps only games since its start and reads no month that ended before it.
  const day = Date.UTC(2026, 11, 2) / 1000, read = [];
  const thisMonth = async (month, _signal, publish) => { read.push(month.getTime()); publish(month.getTime() === monthStart(now).getTime() ? [row(5, day + 60), row(4, day - 60), row(6, day + 9)] : []); };
  const recent = await recentGames(thisMonth, {count: 301, since: day, now});
  assert.deepEqual(recent.map(game => game.meta.gameId), ['5', '6']);
  assert.deepEqual(read, [monthStart(now).getTime()], 'November ended before the period began');
});

test('periods start at their first day and the year at 1 January', () => {
  const now = new Date(Date.UTC(2026, 11, 3, 12));
  assert.equal(rangeSince(rangeById('last25'), now), 0);
  assert.equal(rangeSince(rangeById('week'), now), now.getTime() / 1000 - 7 * 86400);
  assert.equal(rangeSince(rangeById('year'), now), Date.UTC(2026, 0, 1) / 1000);
});

test('payloads face the imported account and prefill prefers the last import', () => {
  const game = row(7, 1, '1. e4 e5', 'Opponent', 'River');
  const payload = importPayload(game, 'river');
  assert.equal(payload.meta.flip, true);
  assert.equal(payload.meta.imported, true);
  assert.equal(payload.meta.perspective, undefined, 'the imported account is never read as the viewer');
  assert.equal(payload.meta.gameId, '7');
  assert.equal('depth' in payload, false, 'a review at the Engine depth setting carries no depth of its own');
  assert.equal(importPayload(game, 'river', 12).depth, 12);
  assert.equal(pliesOf(game.pgn), 2);
  assert.deepEqual([...libraryIds([{id: 'a', meta: {gameId: '9'}}, {id: 'pgn:x'}])], ['a', '9', 'pgn:x']);
  assert.equal(suggestedAccount('lichess', {prefs: {accounts: {lichess: 'Last'}}, settings: {profileAccounts: {lichess: 'Profile'}}}), 'Last');
  assert.equal(suggestedAccount('lichess', {settings: {profileAccounts: {lichess: 'Profile'}}}), 'Profile');
  assert.equal(suggestedAccount('chesscom', {prefs: {accounts: {chesscom: 'bad name!'}}}), '');
});

/* ---------------- In the review ---------------- */

function review(t, {search} = {}) {
  const a = app(t), S = loadGame(a, '1. d4 d5');
  // The initial board has no pending annotation work. Use the single-line SF18 timings below.
  Object.assign(S.settings, {enginePath:'nnue', classifyLines:1, engineLines:1});
  a.call('computeDerived'); a.call('buildUI'); a.call('renderAll');
  a.replace('renderEngineCurrent', () => {});
  a.replace('createEngine', async () => ({...fakeEngine(), buildKey: 'nnue'}));
  a.replace('analyseCalibratedPosition', search || (async () => ({score: {cp: 0}, lines: [], bestmove: 'a1a1'})));
  const hooks = a.run('libraryImportHooks');
  hooks.gap = 0;
  const doc = a.dom.window.document, select = selector => doc.querySelector(selector);
  const open = async (account = 'River', games = [row(11, 2000), row(12, 1000)]) => {
    hooks.archive = () => async (month, _signal, publish) => { if (month.getTime() === monthStart(new Date()).getTime()) publish(games); };
    select('.lib-import-btn').click();
    await until(() => select('#libraryImport').dataset.state === 'form', 'the form');
    select('.li-input').value = account;
    select('.li-input').dispatchEvent(new a.dom.window.Event('input'));
    await until(() => /^Import \d/.test(select('.li-go').textContent) || /No new|full of/.test(select('.li-est-note').textContent), 'the count');
  };
  // Options read as shown: a depth option is its number and name ("12 Fast").
  const shown = node => [...(node.querySelector('.li-depth-opt') || node).childNodes]
    .filter(kid => !kid.classList?.contains('li-k')).map(kid => kid.textContent).join(' ');
  const choose = (label, option) => {
    const field = select(label === 'Depth' ? '.li-depth' : '.li-range');
    field.querySelector('.lib-dd-btn').click();
    [...field.querySelectorAll('.lib-dd-opt')].find(node => shown(node) === option).click();
  };
  return {a, S, hooks, doc, select, open, choose, shown};
}

test('the Import pill in the library header opens a sheet with its estimate', async t => {
  const {a, select, doc, shown} = review(t);
  a.store[SPEED_STORE_KEY] = {'nnue:d4': {ms: 300, at: 1}};
  const button = select('.lib-import-btn');
  assert.equal(button.textContent, 'Import');
  assert.equal(button.parentElement, select('.lib-head'));
  assert.equal(select('.lib-head').nextElementSibling, select('#libraryImport'), 'the sheet opens right under the header');
  assert.equal(select('#libraryImport').inert, true);
  button.click();
  await until(() => select('#libraryImport').dataset.state === 'form', 'the form');
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.equal(select('#libraryImport').inert, false);
  // Order: the account, then which games and how deep, then what that adds up to and the button.
  const visible = node => [...node.children].filter(kid => !kid.hidden).map(kid => kid.className.split(' ').at(-1));
  assert.deepEqual(visible(select('.li-form')), ['li-group', 'li-picks', 'li-sum']);
  assert.deepEqual(visible(select('.li-group')), ['li-sites', 'li-input']);
  assert.deepEqual(visible(select('.li-picks')), ['li-range', 'li-depth']);
  assert.deepEqual(visible(select('.li-sum')), ['li-est', 'li-go']);
  assert.deepEqual([...doc.querySelectorAll('.li-range .lib-dd-opt')].map(shown),
    ['Last 10 games', 'Last 25 games', 'Last 50 games', 'Last 100 games', 'Past 7 days', 'Past 30 days', 'Past 3 months', 'This year']);
  assert.deepEqual([...doc.querySelectorAll('.li-depth .lib-dd-opt')].map(shown),
    ['4', '12 Fast', '14', '16 Recommended', '18', '20 Deep'], 'the current setting is offered too');
  assert.equal(select('.li-depth .lib-dd-cur').textContent, 'Depth 4');
  const workers = a.call('engineWorkerCount', a.state.settings.engineWorkers);
  // Without an account a number of games is estimated at a typical length.
  assert.equal(select('.li-est b').textContent, approx(estimateMs({games: 10, plies: 800, msPerWorker: 300, workers})));
  assert.equal(select('.li-est-note').textContent, 'For 10 games of typical length');
  assert.equal(select('.li-unit').hidden, false);
  assert.match(select('.li-est').title, /earlier reviews on this computer/);
  select('.li-form').requestSubmit();
  assert.equal(select('.li-input').getAttribute('aria-invalid'), 'true');
  assert.match(select('.li-error').textContent, /Enter a username/);
});

test('the games of a range are counted first and depth changes the time', async t => {
  const depths = [];
  const {a, select, open, choose} = review(t, {search: async (_engine, {settings}) => { depths.push(settings.engineDepth); return {score: {cp: 0}, lines: [], bestmove: 'a1a1'}; }});
  a.store[SPEED_STORE_KEY] = {'nnue:d4': {ms: 300, at: 1}};
  const now = Math.floor(Date.now() / 1000), long = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7';
  await open('River', [row(41, now - 3600, long), row(42, now - 2 * 86400, long), row(43, now - 20 * 86400, long)]);
  const workers = a.call('engineWorkerCount', a.state.settings.engineWorkers);
  assert.equal(select('.li-go').textContent, 'Import 3 games');
  assert.equal(select('.li-est b').textContent, approx(estimateMs({games: 3, plies: 30, msPerWorker: 300, workers})));
  assert.equal(select('.li-est-note').textContent, '3 new games');
  choose('Games', 'Past 7 days');
  await until(() => select('.li-go').textContent === 'Import 2 games', 'the week');
  assert.equal(select('.li-est-note').textContent, '2 new games');
  choose('Depth', '12 Fast');
  assert.equal(select('.li-est b').textContent, approx(estimateMs({games: 2, plies: 20, msPerWorker: Math.round(300 * 1.45 ** 8), workers})));
  const closed = [...select('.li-depth .li-depth-opt').childNodes].filter(kid => kid.tagName !== 'SMALL').map(kid => kid.textContent).join('');
  assert.equal(closed, 'Depth 12', 'the closed field leaves the depth’s name to its menu');
  assert.match(select('.li-est').title, /another depth/);
  select('.li-form').requestSubmit();
  await until(() => select('#libraryImport').dataset.state === 'done', 'the import to finish');
  assert.ok(depths.length && depths.every(depth => depth === 12), 'the games are analyzed at the import depth');
  assert.equal(a.state.settings.engineDepth, 4, 'the Engine depth setting is left as it was');
  assert.equal(a.store.settings?.engineDepth ?? 4, 4, 'and so is the saved setting');
  assert.deepEqual(a.store.library.map(rec => rec.id), ['42', '41']);
  assert.equal(a.store['analysis:41'].depth, 12, 'each review keeps the depth it was imported at');
  assert.equal(a.store[IMPORT_STORE_KEY].range, 'week');
});

test('picking another depth for an import does not ask about calibration', async t => {
  const {a, select, open, choose} = review(t);
  Object.assign(a.state.settings, {enginePath: 'nnue', engineDepth: 16});
  await open('River', [row(51, 2000)]);
  choose('Depth', '12 Fast');
  select('.li-form').requestSubmit();
  await until(() => select('#libraryImport').dataset.state === 'done', 'the import to finish');
  assert.equal(select('.calibration-warning-overlay'), null, 'no calibration warning');
  assert.equal(a.state.settings.engineDepth, 16, 'the Engine depth setting is unchanged');
  assert.deepEqual(a.store.library.map(rec => rec.id), ['51']);
});

test('an imported review reopens at its own depth without analyzing again', async t => {
  let searches = 0;
  const {a, S, select, open, choose} = review(t, {search: async () => { searches++; return {score: {cp: 0}, lines: [], bestmove: 'a1a1'}; }});
  Object.assign(a.state.settings, {enginePath: 'nnue', engineDepth: 16});
  a.replace('scoringEvidenceComplete', () => true);   // the stub search records no rating evidence
  S.settings.classifyLines = S.settings.engineLines = 2;
  await open('River', [row(61, 2000), row(62, 1000)]);
  choose('Depth', '12 Fast');
  select('.li-form').requestSubmit();
  await until(() => select('#libraryImport').dataset.state === 'done', 'the import to finish');
  assert.equal(S.reviewDepth, 12, 'the last imported game is open at the import depth');
  // Another game, then the imported one again: it is restored, not analyzed again.
  await a.call('applyGame', {pgn: '1. e4 e5', meta: {}, source: 'pgn'});
  assert.equal(S.reviewDepth, null, 'other games use the Engine depth setting');
  await until(() => !S.analyzing, 'the other game');
  searches = 0;
  await a.call('openLibraryGame', S.library.find(rec => rec.id === '62'));
  assert.equal(S.analyzing, false);
  assert.equal(S.restoredAnalysis, true);
  assert.equal(S.reviewDepth, 12);
  assert.equal(searches, 0, 'no new search');
  // Choosing a depth in Settings applies to the open review too.
  await a.call('setEngineSetting', 'engineDepth', 18, {warn: false});
  assert.equal(S.reviewDepth, null);
  assert.equal(a.state.settings.engineDepth, 18);
});

test('a range with nothing new says so and cannot be imported', async t => {
  const {a, S, select, open} = review(t);
  a.store.library = S.library = [{id: '11', meta: {gameId: '11'}, savedAt: 1}];
  await open('River', [row(11, 2000)]);
  assert.equal(select('.li-est b').textContent, 'Up to date');
  assert.equal(select('.li-unit').hidden, true, 'no "on this computer" without a time');
  assert.equal(select('.li-est-note').textContent, 'No new games in this range');
  assert.equal(select('.li-go').disabled, true);
});

test('a nearly full library warns which games an import pushes out', async t => {
  const {a, S, select, open} = review(t);
  a.store.library = S.library = Array.from({length: LIBRARY_LIMIT - 1}, (_, i) => ({id: 'old' + i, savedAt: 1}));
  await open('River', [row(11, 2000), row(12, 1000)]);
  assert.equal(select('.li-go').textContent, 'Import 2 games');
  assert.equal(select('.li-warn').hidden, false);
  assert.equal(select('.li-warn').textContent, 'Your library keeps 500 games, so this removes the game saved longest ago. Favorites stay.');
});

test('a library full of favorites cannot take an import', async t => {
  const {a, S, select, open} = review(t);
  a.store.library = S.library = Array.from({length: LIBRARY_LIMIT}, (_, i) => ({id: 'fav' + i, savedAt: 1, fav: true}));
  await open('River', [row(11, 2000)]);
  assert.equal(select('.li-est-note').textContent, 'The library is full of favorites');
  assert.equal(select('.li-est b').textContent, '—');
  assert.equal(select('.li-warn').textContent, 'Unstar some games to make room for new ones.');
  assert.equal(select('.li-go').disabled, true);
});

test('importing someone else’s games keeps the user as "you" and shows the games from their side', async t => {
  const {a, S, select, open} = review(t);
  const own = id => ({id: 'own' + id, savedAt: 1, pgn: `[White "River"]
[Black "Rival${id}"]

1. e4 e5 1-0`,
    meta: {gameId: 'own' + id, url: 'https://www.chess.com/game/live/90' + id}});
  a.store.library = S.library = [1, 2, 3, 4].map(own);
  assert.equal(inferredPlayer(a.store, 'chesscom'), 'River');
  const long = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6';
  await open('Star', [row(21, 3000, long, 'Star', 'Foe1'), row(22, 2000, long, 'Foe2', 'Star'), row(23, 1000, long, 'Star', 'Foe3')]);
  select('.li-form').requestSubmit();
  await until(() => select('#libraryImport').dataset.state === 'done', 'the import to finish');
  const saved = id => a.store.library.find(rec => rec.id === id);
  assert.deepEqual(['21', '22', '23'].map(id => saved(id).meta.imported), [true, true, true]);
  assert.equal(inferredPlayer(a.store, 'chesscom'), 'River', 'three games of Star do not outvote the user');
  assert.equal(a.store[PLAYER_HISTORY_KEY], undefined, 'imports are not added to the game history');
  assert.deepEqual([saved('22').meSide, saved('22').playerKnown, saved('22').myName], ['b', false, 'Star'], 'seen from Star’s side, not as "you"');
  assert.deepEqual([saved('21').meSide, saved('21').playerKnown], ['w', false]);
});

test('imported games are reviewed one by one, followed on the board and saved to the library', async t => {
  const {a, S, select, open} = review(t);
  const visited = [];
  const go = a.run('go');
  a.replace('go', to => { visited.push([S.pgn.match(/Black "(\w+)"/)?.[1], to]); return go(to); });
  const long = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7';
  await open('River', [row(11, 2000, long), row(12, 1000, long)]);
  select('.li-form').requestSubmit();
  await until(() => select('#libraryImport').dataset.state === 'done', 'the import to finish');
  assert.deepEqual(a.store.library.map(rec => rec.id), ['12', '11'], 'each game is saved as it finishes');
  assert.equal(S.meta.gameId, '12');
  assert.equal(S.idx, S.total, 'the board ends on the last analyzed move');
  assert.ok(visited.some(([who, to]) => who === 'Opponent11' && to === 10));
  assert.equal(select('.li-head').textContent, '2 of 2 analyzed');
  assert.equal(select('.li-stop').hidden, true);
  assert.deepEqual(a.store[IMPORT_STORE_KEY], {site: 'chesscom', range: 'last10', accounts: {chesscom: 'River'}});
  assert.ok(a.store[SPEED_STORE_KEY]['nnue:d4'].ms >= 0, 'the run measured this computer');
});

test('the library stays open while importing and games already in it are skipped', async t => {
  const gate = deferred();
  const {a, S, select, open, hooks} = review(t, {search: async () => { await gate.promise; return {score: {cp: 0}, lines: [], bestmove: 'a1a1'}; }});
  a.store.library = S.library = [{id: '11', meta: {gameId: '11'}, savedAt: 1}];
  await open();
  select('.li-form').requestSubmit();
  await until(() => select('#libraryImport').dataset.state === 'running' && S.meta.gameId === '12', 'the first game');
  a.call('setLibraryOpen', false);
  select('#libraryRail').dispatchEvent(new a.dom.window.Event('mouseleave'));
  assert.equal(S.libraryOpen, true);
  assert.equal(select('#libraryRail').classList.contains('open'), true);
  assert.equal(select('.li-head').textContent, '0 of 1 analyzed');
  assert.match(select('.li-game').textContent, /^vs Opponent12 · move 0\/3$/);
  assert.match(select('.li-left').textContent, /left$/);
  gate.resolve();
  await until(() => select('#libraryImport').dataset.state === 'done', 'the import to finish');
  assert.deepEqual(a.store.library.map(rec => rec.id), ['12', '11']);
  a.call('setLibraryOpen', false);
  assert.equal(S.libraryOpen, false, 'a finished import no longer holds the library open');
  hooks.archive = null;
});

test('stopping keeps the finished games and shows the last one', async t => {
  const hang = deferred();
  let a;
  const {a: built, S, select, open} = review(t, {search: async () => (a.state.meta.gameId === '22' ? hang.promise : {score: {cp: 0}, lines: [], bestmove: 'a1a1'})});
  a = built;
  await open('River', [row(21, 3000), row(22, 2000), row(23, 1000)]);
  select('.li-form').requestSubmit();
  await until(() => a.store.library?.length === 1 && S.meta.gameId === '22', 'the second game to start');
  assert.equal(select('.li-head').textContent, '1 of 3 analyzed');
  select('.li-stop').click();
  await until(() => select('#libraryImport').dataset.state === 'done' && S.meta.gameId === '21' && !S.analyzing, 'the stop');
  assert.deepEqual(a.store.library.map(rec => rec.id), ['21']);
  assert.equal(S.pgn, a.store.library[0].pgn, 'the last finished game is back on the board');
  assert.equal(select('.li-game').textContent, 'Stopped.');
  assert.equal(select('.li-dismiss').hidden, false);
  select('.li-dismiss').click();
  assert.equal(select('#libraryImport').dataset.state, 'idle');
});

test('opening another game ends the import and moving away pauses following', async t => {
  const steps = [];
  const {a, S, select, open} = review(t, {search: () => { const step = deferred(); steps.push(step); return step.promise; }});
  a.state.settings.engineWorkers = 1;
  await open('River', [row(31, 2000), row(32, 1000)]);
  select('.li-form').requestSubmit();
  await until(() => S.meta.gameId === '31' && steps.length === 1, 'the first search');
  const answer = () => steps.at(-1).resolve({score: {cp: 0}, lines: [], bestmove: 'a1a1'});
  answer(); await until(() => steps.length === 2, 'the second search');
  answer(); await until(() => steps.length === 3, 'the third search');
  a.call('flushProgress', S.batchGen);
  assert.equal(S.idx, 1, 'the board follows the newest analyzed move');
  a.call('go', 0);
  answer(); await until(() => steps.length === 4, 'the fourth search');
  a.call('flushProgress', S.batchGen);
  assert.equal(S.idx, 0, 'a move the user chose is left alone');
  a.call('go', 2);
  answer(); await until(() => steps.length === 5, 'the fifth search');
  a.call('flushProgress', S.batchGen);
  assert.equal(S.idx, 3, 'following resumes once the user is back at the newest move');
  await a.call('applyGame', {pgn: '1. c4 c5', meta: {gameId: 'mine'}, analysis: null});
  await until(() => select('#libraryImport').dataset.state === 'done', 'the import to end');
  assert.equal(select('.li-game').textContent, 'Stopped because another game was opened.');
  assert.equal(S.meta.gameId, 'mine');
  assert.equal(a.store.library, undefined);
});

test('speed estimates separate single-line scores from depth-based alternatives on both builds', () => {
  for (const enginePath of ['nnue','sf19lite']) {
    const one = {enginePath, engineDepth:16, classifyLines:1}, two = {...one, classifyLines:2};
    const speeds = recordSpeed({}, one, {positions:10, ms:1000});
    assert.equal(workerSpeed(speeds, two).source, 'guess');
    assert.ok(guessWorkerMs(two) > guessWorkerMs(one));
    const updated = recordSpeed(speeds, two, {positions:10, ms:8000});
    assert.equal(workerMs(updated, one), 100);
    assert.equal(workerMs(updated, two), 800);
    assert.notEqual(speedKey(two), speedKey({...two, engineDepth:18}));
    assert.equal(workerSpeed(updated, {...two, classifyLines:3}).source, 'guess');
  }
});
