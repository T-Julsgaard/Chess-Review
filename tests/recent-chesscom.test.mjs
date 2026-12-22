import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.chrome = {};
const {setCachedGame} = await import('../gamecache.js');
const {findGameById} = await import('../chesscom.js');
const {playerArchive, monthStart} = await import('../lib/review-archive-source.js');
const {createProfileStore} = await import('../lib/profile/store.js');
const {collectProfile, loadSavedProfile} = await import('../lib/profile/collector.js');
const {loadProfilePgn, monthUrl} = await import('../lib/profile/pgn-source.js');

function setup(t) {
  const data = {};
  const local = {
    async get(keys) {
      return Object.fromEntries([].concat(keys).map(key => [key, structuredClone(data[key])]));
    },
    async set(entries) { Object.assign(data, structuredClone(entries)); },
  };
  chrome.storage = {local};
  const now = new Date();
  const game = {
    url:'https://www.chess.com/game/live/190406812118', end_time:Math.floor(+now / 1000),
    white:{username:'Alice', result:'win'}, black:{username:'Bob', result:'resigned'},
    time_class:'blitz', time_control:'180', rules:'chess', rated:true,
    pgn:'[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0',
  };
  const published = [], requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url);
    const games = url.includes('/bob/') ? [game] : published;
    return {ok:true, json:async () => url.endsWith('/archives')
      ? {archives:[monthUrl('Alice', game.end_time)]} : {games}};
  });
  const store = createProfileStore(local);
  return {game, store, now, published, requests};
}

test('a review from the opponent fills both Library and Playstyle until the archive catches up', async t => {
  const {game, store, now, published, requests} = setup(t);
  const id = '190406812118';
  const profile = () => collectProfile({site:'chesscom', account:'ALICE', store, now});
  const archive = async () => {
    const rows = [];
    await playerArchive('chesscom', 'Alice')(monthStart(now), undefined, batch => rows.push(...batch));
    return rows.map(row => row.meta.gameId);
  };
  const before = await profile();
  assert.equal(before.rows.length, 0);
  assert.deepEqual(await findGameById(['Alice','Bob'], id), game);
  await new Promise(setImmediate);
  requests.length = 0;
  const fresh = await loadSavedProfile(store, 'chesscom', 'Alice');
  assert.equal(fresh.updatedAt, before.updatedAt);
  assert.deepEqual(fresh.rows.map(row => row.id), [id]);
  assert.equal(await loadProfilePgn('chesscom', fresh.rows[0], undefined, 'Alice'), game.pgn);
  assert.deepEqual(requests, []);
  assert.deepEqual(await archive(), [id]);
  assert.deepEqual((await profile()).rows.map(row => row.id), [id]);
  published.push(game);
  assert.deepEqual(await archive(), [id]);
  assert.deepEqual((await profile()).rows.map(row => row.id), [id]);
});

test('opening Playstyle directly retains new games without postponing a full profile refresh', async t => {
  const {game, store, now, published, requests} = setup(t);
  published.push({...game, url:'https://www.chess.com/game/live/12345678'});
  const saved = await collectProfile({site:'chesscom', account:'Alice', store, now});
  published.push(game, game);
  requests.length = 0;
  const updated = await loadSavedProfile(store, 'chesscom', 'Alice', {checkCurrent: () => true});
  assert.deepEqual(requests, [monthUrl('Alice', game.end_time)]);
  assert.equal(updated.updatedAt, saved.updatedAt);
  assert.deepEqual(updated.rows.map(row => row.id), ['12345678', '190406812118']);
  t.mock.method(globalThis, 'fetch', async () => { throw Error('Offline'); });
  const offline = await loadSavedProfile(store, 'chesscom', 'Alice', {checkCurrent: () => true});
  assert.deepEqual(offline.rows, updated.rows);
  assert.equal(offline.updatedAt, saved.updatedAt);
});

test('a late game is not frozen out at midnight on the first day of a new UTC month', async t => {
  t.mock.timers.enable({apis:['Date'], now:Date.UTC(2027, 0, 1, 0, 2)});
  const {game, published, now} = setup(t);
  const previous = monthStart(now, -1);
  const load = playerArchive('chesscom', 'Alice');
  const rows = [];
  const older = {...game, url:'https://www.chess.com/game/live/12345678', end_time:game.end_time-600};
  published.push(older);
  await load(previous, undefined, batch => rows.push(...batch));
  assert.equal(rows.length, 1);
  await new Promise(setImmediate);
  rows.length = 0;
  published.push({...game, end_time:game.end_time-180});
  t.mock.timers.tick(600000);
  await load(previous, undefined, batch => rows.push(...batch));
  assert.deepEqual(rows.map(row => row.meta.gameId), ['190406812118', '12345678']);
});

test('Playstyle checks the current month even if the public index omits it', async t => {
  const {game, store, now} = setup(t);
  const current = monthUrl('Alice', game.end_time);
  t.mock.method(globalThis, 'fetch', async url => Response.json(url === current ? {games:[game]} : {archives:[]}));
  const result = await collectProfile({site:'chesscom', account:'Alice', store, now});
  assert.deepEqual(result.rows.map(row => row.id), ['190406812118']);
});

test('recent games are limited to the requested player, site and UTC month', async t => {
  const {game, now} = setup(t);
  await setCachedGame('chesscom', '190406812118', game);
  await setCachedGame('lichess', 'other', game);
  const rows = [];
  const read = (name, month) => playerArchive('chesscom', name)(month, undefined, batch => rows.push(...batch));
  await read('Alice2', monthStart(now));
  await read('Alice', monthStart(now, -1));
  assert.equal(rows.length, 0);
  await read('Alice', monthStart(now));
  assert.equal(rows.length, 1);
});
