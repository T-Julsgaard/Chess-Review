import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {requestDirectGame as fetchDirectGame, sharedDirectGame} from '../lib/direct-game.js';
import {fetchDirectGame as packagedLookup} from '../lib/direct-game.js';

const id = '98765432';
const game = {id:Number(id), isFinished:true, typeName:'Standard Chess', moveList:'nv0KoE7F',
  pgnHeaders:{White:'Alice', Black:'Bob', Result:'0-1', PlyCount:'4'}};

test('a review click takes over an unfinished preview download for the same game',async t=>{
  let release;
  const fetch=t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>{release=resolve;}));
  const controller=new AbortController();
  const preview=sharedDirectGame(id,controller.signal);
  controller.abort();
  await assert.rejects(preview,{name:'AbortError'});
  const click=sharedDirectGame(id);
  release(Response.json({game}));
  assert.match((await click).pgn,/Qh4#/);
  assert.equal(fetch.mock.callCount(),1);
});

test('navigation aborts an abandoned download when no click takes it over',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const fetch=t.mock.method(globalThis,'fetch',()=>new Promise(()=>{}));
  const controller=new AbortController();
  const preview=sharedDirectGame(id,controller.signal);
  controller.abort();
  await assert.rejects(preview,{name:'AbortError'});
  t.mock.timers.tick(150);
  assert.equal(fetch.mock.calls[0].arguments[1].signal.aborted,true);
});

test('only the local build requests the exact game, without credentials, and replays its moves', async t => {
  assert.equal(await packagedLookup(id), null);
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({game}));
  const result = await fetchDirectGame(id);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://www.chess.com/callback/live/game/' + id);
  assert.equal(options.credentials, 'omit');
  assert.equal(options.redirect, 'error');
  const board = new Chess();
  board.loadPgn(result.pgn);
  assert.deepEqual(board.history(), ['f3','e5','g4','Qh4#']);
  assert.equal(board.getHeaders().Link, result.url);
  assert.equal(board.getHeaders().Result, '0-1');
  assert.equal(await fetchDirectGame('../1234'), null);
  assert.equal(fetch.mock.callCount(), 1);
});

test('in-progress games stop review and invalid or unrelated responses fall back', async t => {
  let override = {isFinished:false};
  t.mock.timers.enable({apis:['setTimeout']});
  t.mock.method(globalThis, 'fetch', async () => Response.json({game:{...game,...override}}));
  const pending = fetchDirectGame(id);
  await new Promise(setImmediate);
  t.mock.timers.tick(250);
  assert.deepEqual(await pending, {unfinished:true});
  for (override of [{id:98765431}, {typeName:'Atomic'}, {moveList:'nv0K'},
    {moveList:'nv0KoE7a'}, {moveList:'nv0KoE7%'},
    {pgnHeaders:{...game.pgnHeaders,Result:'1-0'}}, {pgnHeaders:{...game.pgnHeaders,Link:'https://www.chess.com/game/1234'}}]) {
    assert.equal(await fetchDirectGame(id), null);
  }
});

test('missing moves get one short retry, HTTP errors fall through immediately', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => ++calls === 1 ? Response.json({game:{...game,moveList:''}})
    : calls === 2 ? Response.json({game}) : new Response(null,{status:403}));
  const opening = fetchDirectGame(id);
  await new Promise(setImmediate);
  t.mock.timers.tick(250);
  assert.ok((await opening).pgn);
  assert.equal(await fetchDirectGame(id), null);
  assert.equal(calls, 3);
});

test('a stalled response body is bounded and parent cancellation propagates', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  t.mock.method(globalThis, 'fetch', async () => ({ok:true,json:() => new Promise(()=>{})}));
  const fallback = fetchDirectGame(id);
  await new Promise(setImmediate);
  t.mock.timers.tick(1800);
  assert.equal(await fallback,null);
  const controller = new AbortController();
  const opening = fetchDirectGame(id,controller.signal);
  controller.abort();
  await assert.rejects(opening,{name:'AbortError'});
});

for (const [reason, first] of [
  ['publication lag', null],
  ['stale game status', {...game, isFinished:false}],
  ['missing result', {...game, pgnHeaders:{...game.pgnHeaders,Result:'*'}}],
]) test('direct lookup recovers from ' + reason + ' without opening an unfinished game', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let calls = 0;
  t.mock.method(globalThis,'fetch',async () => ++calls === 1
    ? first ? Response.json({game:first}) : new Response(null,{status:404})
    : Response.json({game:{...game,typeName:'Live Chess'}}));
  const pending = fetchDirectGame(id);
  await new Promise(setImmediate);
  assert.equal(calls,1);
  t.mock.timers.tick(300);
  assert.match((await pending).pgn,/Qh4#/);
  assert.equal(calls,2);
});
