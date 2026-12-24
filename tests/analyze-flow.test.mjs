import test from 'node:test';
import assert from 'node:assert/strict';

// The API facade is captured at import time, just as it is in an extension page.
globalThis.chrome = {};
const { analyzeActiveTab, reloadActiveAndAnalyze, openAnalysisTab, openBlankWorkspaceTab, analyzeChesscomUrl, loadGameFromTab } = await import('../analyze-flow.js');
import {createImportRequest} from '../lib/import-request.js';
const {app,deferred,settle} = await import('./helpers/app.mjs');

function setup(t, url = 'https://www.chess.com/game/live/12345678') {
  const store = {}, opened = [], listeners = new Set();
  const tabs = new Map([[1, { id: 1, url, index: 1, windowId: 10 }]]);
  const state = { activeId: 1, store, opened, listeners, tabs };
  Object.assign(globalThis.chrome, {
    runtime: { getURL: path => `chrome-extension://test/${path}` },
    storage: { local: {
      async get(key) { return Array.isArray(key) ? Object.fromEntries(key.map(k=>[k,store[k]])) : { [key]: store[key] }; },
      async set(data) { Object.assign(store, structuredClone(data)); },
      async remove(key) { delete store[key]; },
    } },
    tabs: {
      async query() { return [tabs.get(state.activeId)]; },
      async get(id) { if (!tabs.has(id)) throw Error('Tab closed'); return tabs.get(id); },
      async sendMessage() { throw Error('Receiving end does not exist'); },
      async create(data) { opened.push(data); },
      onUpdated: { addListener(fn) { listeners.add(fn); }, removeListener(fn) { listeners.delete(fn); } },
      async reload(id) { for (const listener of [...listeners]) listener(id, { status: 'complete' }); },
    },
  });
  t.mock.method(globalThis, 'fetch', async url => ({
    ok: true,
    json: async () => ({ games: [{ url: 'https://www.chess.com/game/live/12345678', pgn: '1. e4 e5 1-0' }] }),
    text: async () => '[Result "1-0"]\n\n1. e4 e5 1-0',
  }));
  state.payload = () => Object.entries(store).find(([key]) => key.startsWith('job:'))?.[1];
  return state;
}

function delayedArchive(t, timeControl, path = 'game/190296519794') {
  const state = setup(t, 'https://www.chess.com/' + path);
  const game = {url:'https://www.chess.com/game/live/190296519794', pgn:'1. e4 e5 1-0'};
  const month = new Date().toISOString().slice(0,7).replace('-', '/');
  const current = name => `https://api.chess.com/pub/player/${name}/games/${month}`;
  const requests = [], published = new Set(), revalidated = [];
  t.mock.method(chrome.tabs, 'sendMessage', async () => ({usernames:['Alice','Bob']}));
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push(url);
    if (options.cache === 'no-cache') revalidated.push(url);
    const older = {...game, url:'https://www.chess.com/game/live/190296519793', time_control:timeControl};
    return {ok:true, json:async () => ({archives:[], games:published.has(url) ? [older,game] : [older]})};
  });
  return {state, requests, published, revalidated, alice:current('alice'), bob:current('bob')};
}

const directUrl = 'https://www.chess.com/callback/live/game/190296519794';

for (const preview of [true,false]) test((preview ? 'preview' : 'review') + ' can open a finished game before either archive lists it', async t => {
  const state = setup(t, 'https://www.chess.com/game/190296519794');
  t.mock.method(chrome.tabs, 'sendMessage', async () => ({postGame:true,justFinished:true}));
  globalThis.fetch.mock.mockImplementation(async () => Response.json({game:{
    id:190296519794, isFinished:true, typeName:'Live Chess', moveList:'nv0KoE7F',
    pgnHeaders:{White:'Alice', Black:'Bob', Result:'0-1'},
  }}));
  if (!preview) await analyzeActiveTab();
  const result = preview ? await loadGameFromTab(1,{previewKey:'chesscom:190296519794'}) : state.payload();
  assert.match(result.pgn,/Qh4#/);
  assert.equal(state.opened.length,preview ? 0 : 1);
  assert.deepEqual(globalThis.fetch.mock.calls.map(call=>call.arguments[0]),[directUrl]);
});

test('a fresh game skips history and revalidates both players after two seconds', async t => {
  t.mock.timers.enable({apis:['Date','setTimeout'], now:Date.UTC(2026, 11, 12)});
  const {state, requests, published, alice, bob} = delayedArchive(t, '180');
  chrome.tabs.sendMessage.mock.mockImplementation(async () => ({usernames:['Alice','Bob'],postGame:true,justFinished:true}));
  state.store.username = 'Other';
  state.tabs.get(1).url += '?username=Unrelated';
  const opening = analyzeActiveTab();
  await new Promise(setImmediate);
  const live = 'https://api.chess.com/pub/player/alice/games/live/180/0';
  const opponent = live.replace('alice','bob');
  assert.deepEqual(requests,[directUrl,alice,bob,live,opponent]);
  published.add(bob);
  t.mock.timers.tick(2000);
  await opening;
  assert.deepEqual(requests,[directUrl,alice,bob,live,opponent,alice,bob]);
  assert.equal(state.opened.length,1);
});

test('a fresh game with a stalled public archive reaches manual recovery within the budget', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const {state} = delayedArchive(t, '180');
  chrome.tabs.sendMessage.mock.mockImplementation(async () => ({usernames:['Alice','Bob'],postGame:true,justFinished:true}));
  globalThis.fetch.mock.mockImplementation(() => new Promise(()=>{}));
  const opening = assert.rejects(analyzeActiveTab(),{code:'ARCHIVE_UNAVAILABLE'});
  await new Promise(setImmediate);
  t.mock.timers.tick(1800); // direct request timeout
  await new Promise(setImmediate);
  t.mock.timers.tick(12000);
  await opening;
  assert.equal(state.opened.length,0);
});

test('a stale player archive does not delay a match in the opponent’s current month', async t => {
  const {state, requests, published, alice, bob} = delayedArchive(t, '180');
  published.add(bob);
  await analyzeActiveTab();
  assert.deepEqual(requests, [alice, bob]);
  assert.equal(state.payload().meta.gameId, '190296519794');
});

for (const [source, control, route] of [['active','180','180/0'], ['pasted','300+3','300/3']]) {
  test(`${source} live review recovers the exact missing game from the time-control archive`, async t => {
    t.mock.timers.enable({apis:['setTimeout']});
    const {state, requests, published, alice} = delayedArchive(t, control);
    const fallback = 'https://api.chess.com/pub/player/alice/games/live/' + route;
    published.add(fallback);
    const opening = source === 'active' ? analyzeActiveTab()
      : analyzeChesscomUrl('https://www.chess.com/game/live/190296519794?username=Alice');
    await new Promise(setImmediate);
    t.mock.timers.tick(5000);
    await opening;
    assert.equal(requests.filter(url => url === alice).length, 2);
    assert.deepEqual(requests.filter(url => url.includes('/games/live/')), [fallback]);
    assert.ok(!requests.some(url => url.endsWith('/pgn')));
    assert.equal(state.payload().meta.gameId, '190296519794');
    assert.equal(state.opened.length, 1);
  });
}

for (const [type, count] of [['live',1], ['daily',0]]) {
  test(`${type} archive miss never substitutes a different game or probes multiple controls`, async t => {
    t.mock.timers.enable({apis:['setTimeout']});
    const {state, requests} = delayedArchive(t, '180', 'game/' + type + '/190296519794');
    const missing = assert.rejects(analyzeActiveTab(), {code:'ARCHIVE_MISS'});
    await new Promise(setImmediate);
    t.mock.timers.tick(5000);
    await new Promise(setImmediate);
    t.mock.timers.tick(10000);
    await missing;
    assert.equal(requests.filter(url => url.includes('/games/live/')).length, count);
    assert.ok(!requests.some(url => url.endsWith('/pgn')));
    assert.equal(state.opened.length, 0);
  });
}

test('a late live game opens automatically from the opponent after the first retry and time-control miss', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const {state, requests, published, alice, bob, revalidated} = delayedArchive(t, '180');
  const opening = analyzeActiveTab();
  await new Promise(setImmediate);
  t.mock.timers.tick(5000);
  await new Promise(setImmediate);
  assert.equal(state.opened.length, 0);
  assert.match(requests.at(-1), /games\/live\/180\/0$/);
  const count = requests.length;
  published.add(bob);
  t.mock.timers.tick(10000);
  await opening;
  assert.deepEqual(requests.slice(count), [alice, bob]);
  assert.deepEqual(revalidated, [alice, bob, 'https://api.chess.com/pub/player/alice/games/live/180/0', alice, bob]);
  assert.equal(state.opened.length, 1);
  assert.equal(state.payload().meta.gameId, '190296519794');
});

test('a short publication delay recovers on one current-month recheck', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const {state, requests, published, alice, bob, revalidated} = delayedArchive(t);
  const opening = analyzeActiveTab();
  await new Promise(setImmediate);
  assert.equal(state.opened.length, 0);
  const firstSearch = requests.length;
  published.add(bob);
  t.mock.timers.tick(5000);
  await opening;
  assert.deepEqual(requests.slice(firstSearch), [alice, bob]);
  assert.deepEqual(revalidated, [alice, bob]);
  assert.equal(state.opened.length, 1);
  assert.equal(state.payload().meta.gameId, '190296519794');
});

test('a longer archive delay offers recovery and a later click finds the exact game', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const {state, requests, published, alice} = delayedArchive(t);
  const missing = assert.rejects(analyzeActiveTab(), error =>
    error.code === 'ARCHIVE_MISS' && /minutes.*PGN/.test(error.message));
  await new Promise(setImmediate);
  t.mock.timers.tick(5000);
  await new Promise(setImmediate);
  t.mock.timers.tick(10000);
  await missing;
  assert.equal(requests.filter(url => url === alice).length, 3);
  assert.equal(state.opened.length, 0);
  published.add(alice);
  await analyzeActiveTab();
  assert.equal(state.payload().meta.gameId, '190296519794');
});

for (const stage of ['first', 'final']) test('canceling the ' + stage + ' archive recheck stops all further requests', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const {state, requests} = delayedArchive(t);
  const request = createImportRequest();
  t.after(() => request.dispose());
  const canceled = assert.rejects(analyzeActiveTab(undefined, 1, request), {code:'IMPORT_CANCELLED'});
  await new Promise(setImmediate);
  if (stage === 'final') {
    t.mock.timers.tick(5000);
    await new Promise(setImmediate);
  }
  const count = requests.length;
  request.cancel();
  await canceled;
  t.mock.timers.tick(15000);
  await new Promise(setImmediate);
  assert.equal(requests.length, count);
  assert.equal(state.opened.length, 0);
});

test('a stale preview key cannot download the newly opened game',async t=>{
  const {requests}=delayedArchive(t,'60');
  await assert.rejects(loadGameFromTab(1,{previewKey:'chesscom:99999999'}),/Game changed/);
  assert.deepEqual(requests,[]);
});

test('a first postgame preview distinguishes delayed publication from an older missing game',async t=>{
  const {requests,alice,bob}=delayedArchive(t,'60');
  chrome.tabs.sendMessage.mock.mockImplementation(async()=>({usernames:['Alice','Bob'],justFinished:true}));
  await assert.rejects(loadGameFromTab(1,{previewKey:'chesscom:190296519794'}),
    {code:'ARCHIVE_MISS',publicationPending:true});
  assert.deepEqual(requests,[alice,bob]);
});

test('previews use their own retry schedule without an extra archive recheck', async t => {
  const {requests, alice, bob} = delayedArchive(t, '180');
  await assert.rejects(loadGameFromTab(1), {code:'ARCHIVE_MISS'});
  assert.deepEqual(requests.filter(url => url === alice || url === bob), [alice,bob]);
  assert.ok(!requests.some(url => url.includes('/games/live/')));
  assert.ok(!requests.some(url => url.endsWith('/pgn')));
});

test('Chess.com without a content script uses the saved username and URL', async t => {
  const s = setup(t);
  await analyzeActiveTab('saved-user');
  assert.equal(s.opened.length, 1);
  assert.equal(s.payload().meta.gameId, '12345678');
  assert.equal(Object.hasOwn(s.payload(), 'theme'), false);
});

for (const url of ['https://www.chess.com/game/live/12345678','https://lichess.org/AAAAAAAA']) {
  test(`button preview imports ${url} without opening or reloading a tab or changing settings`,async t=>{
    const s=setup(t,url);s.store.username='Alice';s.store.settings={engineDepth:16,enginePath:'nnue'};
    let reloads=0;t.mock.method(chrome.tabs,'reload',async()=>{reloads++;});
    const payload=await loadGameFromTab(1);
    assert.ok(payload.pgn);assert.equal(s.opened.length,0);assert.equal(reloads,0);
    assert.equal(s.payload(),undefined);assert.deepEqual(s.store.settings,{engineDepth:16,enginePath:'nnue'});
  });
}

for (const url of ['https://www.chess.com/game/live/12345678', 'https://lichess.org/AAAAAAAA', 'https://lichess.org/game/AAAAAAAAabcd']) {
  test(`analysis opens immediately to the right of its source: ${url}`, async t => {
    const s = setup(t, url);
    await analyzeActiveTab('saved-user');
    assert.equal(s.opened.length, 1);
    assert.equal(s.opened[0].index, 2, 'A game in the second tab opens its review in the third');
    assert.equal(s.opened[0].windowId, 10);
  });

  test(`analysis follows the original source after tab switches and moves: ${url}`, async t => {
    const s = setup(t, url), pending = deferred();
    t.mock.method(chrome.tabs, 'sendMessage', () => pending.promise);
    const opening = analyzeActiveTab('saved-user');
    await settle();
    s.tabs.set(2, {id:2, url:'https://lichess.org/BBBBBBBB', index:0, windowId:20});
    s.activeId = 2;
    s.tabs.set(1, {...s.tabs.get(1), index:4, windowId:30});
    pending.resolve({});
    await opening;
    assert.equal(s.opened.length, 1);
    assert.equal(s.opened[0].index, 5);
    assert.equal(s.opened[0].windowId, 30);
  });
}

test('pasted analysis uses the active chess tab for placement', async t => {
  const s = setup(t, 'https://lichess.org/AAAAAAAA');
  await openAnalysisTab({pgn:'1. e4 e5'});
  assert.equal(s.opened[0].index, 2);
  assert.equal(s.opened[0].windowId, 10);
});

test('a Lichess signup redirect uses visible moves to open the current game', async t => {
  const s = setup(t, 'https://lichess.org/game/9pnmvxvAERfi');
  t.mock.method(chrome.tabs, 'sendMessage', async () => ({site:'lichess', gameId:'9pnmvxvA', movetext:'1. e4 e5 2. Nf3 Nf6', flip:false}));
  t.mock.method(globalThis, 'fetch', async () => ({ok:true, text:async()=> '<!DOCTYPE html><html>Sign up</html>'}));
  await analyzeActiveTab();
  assert.equal(s.opened.length, 1);
  assert.equal(s.payload().pgn, '1. e4 e5 2. Nf3 Nf6');
  assert.equal(s.payload().meta.gameId, '9pnmvxvA');
  assert.equal(s.store['gamecache:lichess:9pnmvxvA'], undefined);
});

test('a cached Lichess signup page is replaced by a fresh PGN import', async t => {
  const s = setup(t, 'https://lichess.org/game/9pnmvxvA');
  s.store['gamecache:lichess:9pnmvxvA'] = {data:'<!DOCTYPE html><html>Sign up</html>', t:0};
  await analyzeActiveTab();
  assert.equal(s.opened.length, 1);
  assert.equal(s.payload().pgn, '[Result "1-0"]\n\n1. e4 e5 1-0');
});

test('Lichess replay recovery prefers the full PGN so ratings, result and setup are retained', async t => {
  const s = setup(t, 'https://lichess.org/game/9pnmvxvA/black');
  const pgn = '[Event "Replay"]\n[White "Player"]\n[WhiteElo "1500"]\n[Result "*"]\n[SetUp "1"]\n[FEN "7k/8/8/8/8/8/4P3/4K3 b - - 0 37"]\n\n37... Kh7 38. e4 *';
  t.mock.method(chrome.tabs, 'sendMessage', async () => ({site:'lichess', gameId:'9pnmvxvA', pgn, movetext:'1. e4 e5', flip:true}));
  t.mock.method(globalThis, 'fetch', async () => ({ok:true, text:async()=> '<html>Sign up</html>'}));
  await analyzeActiveTab();
  assert.equal(s.opened.length, 1);
  assert.equal(s.payload().pgn, pgn);
  assert.equal(s.payload().meta.flip, true);
  assert.equal(s.store['gamecache:lichess:9pnmvxvA'], undefined, 'DOM recovery is never frozen in the API cache');
});

for (const fallback of ['unrelated site', 'closed source', 'unavailable position', 'failed lookup']) {
  test(`analysis keeps default tab placement with ${fallback}`, async t => {
    const s = setup(t, fallback === 'unrelated site' ? 'https://example.test/' : undefined);
    if (fallback === 'closed source') s.tabs.delete(1);
    if (fallback === 'unavailable position') delete s.tabs.get(1).index;
    if (fallback === 'failed lookup') t.mock.method(chrome.tabs, 'query', async () => {throw Error('No window');});
    await openAnalysisTab({pgn:'1. e4 e5'}, fallback === 'closed source' ? {sourceTabId:1} : {});
    assert.equal(s.opened.length, 1);
    assert.deepEqual(Object.keys(s.opened[0]), ['url']);
  });
}

test('a rejected adjacent launch retries default placement with the same game handoff', async t => {
  const s = setup(t), attempts = [];
  t.mock.method(chrome.tabs, 'create', async properties => {
    attempts.push(properties);
    if (properties.index != null) throw Error('Source window closed');
    return {id:99};
  });
  const tab = await openAnalysisTab({pgn:'1. e4 e5'}, {sourceTabId:1});
  assert.equal(tab.id, 99);
  assert.equal(attempts.length, 2);
  assert.deepEqual(attempts[0], {url:attempts[1].url, index:2, windowId:10});
  assert.deepEqual(Object.keys(attempts[1]), ['url']);
  assert.equal(Object.keys(s.store).filter(key => key.startsWith('job:')).length, 1);
  assert.equal(s.payload().pgn, '1. e4 e5');
});

for (const url of ['https://www.chess.com/game/live/12345678', 'https://lichess.org/AAAAAAAA']) {
  test(`source themes from stale content scripts are discarded: ${url}`, async t => {
    const s = setup(t, url);
    t.mock.method(chrome.tabs, 'sendMessage', async () => ({
      ok: true, gameId: url.includes('lichess') ? 'AAAAAAAA' : '12345678',
      theme: { boardTheme: 'green', boardUrl: 'https://example.test/board.png' },
    }));
    await analyzeActiveTab('saved-user');
    assert.equal(s.opened.length, 1);
    assert.equal(Object.hasOwn(s.payload(), 'theme'), false);
  });
}

test('missing content script and username produces a recoverable username error', async t => {
  setup(t);
  await assert.rejects(analyzeActiveTab(''), err => err.code === 'NO_USERNAME' && err.tabId === 1 && err.needsReload === true);
});

test('a page that answers without player names is not reloaded', async t => {
  setup(t);
  t.mock.method(chrome.tabs, 'sendMessage', async () => ({gameId:'12345678', usernames:[]}));
  await assert.rejects(analyzeActiveTab(''), err => err.code === 'NO_USERNAME' && err.needsReload === false);
});

test('a tab opened before the installation is reviewed after a reload, once its players appear', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const s = setup(t);
  let reloaded = false, reads = 0;
  const reload = chrome.tabs.reload;
  t.mock.method(chrome.tabs, 'reload', async id => { reloaded = true; return reload(id); });
  t.mock.method(chrome.tabs, 'sendMessage', async () => {
    if (!reloaded) throw Error('Receiving end does not exist');
    return {gameId:'12345678', usernames: ++reads > 1 ? ['Alice','Bob'] : []};
  });
  const first = await analyzeActiveTab().catch(error => error);
  assert.equal(first.needsReload, true);
  const retry = reloadActiveAndAnalyze(undefined, first.tabId);
  for (const wait of [900, 1000]) {
    await new Promise(setImmediate);
    t.mock.timers.tick(wait);
  }
  await retry;
  assert.equal(reads, 2);
  assert.equal(s.opened.length, 1);
  assert.equal(s.payload().meta.gameId, '12345678');
});

test('active-tab imports do not permanently adopt the first detected player',async t=>{
  const s=setup(t);t.mock.method(chrome.tabs,'sendMessage',async()=>({gameId:'12345678',usernames:['SomeoneElse','TheirOpponent']}));
  await analyzeActiveTab();assert.equal(s.opened.length,1);assert.equal(s.store.username,undefined);
});

const perspectiveUrl = 'https://www.chess.com/game/live/185657116394?username=julsgaard&move=0';
const perspectiveGame = {
  url:'https://www.chess.com/game/live/185657116394',
  white:{username:'JaJaMinks'},black:{username:'Julsgaard'},
  pgn:'[Site "Chess.com"]\n[White "JaJaMinks"]\n[Black "Julsgaard"]\n[Result "0-1"]\n\n1. e4 e5 0-1',
};

for(const source of ['active','pasted'])test(`fresh ${source} import uses the link player for lookup and Black perspective`,async t=>{
  const s=setup(t,perspectiveUrl),requests=[];
  t.mock.method(globalThis,'fetch',async url=>{requests.push(url);return {ok:true,json:async()=>({games:[perspectiveGame]})};});
  if(source==='active')await analyzeActiveTab();else await analyzeChesscomUrl(perspectiveUrl);
  assert.ok(requests.length>0);assert.ok(requests.every(url=>url.includes('/player/julsgaard/')));
  assert.equal(s.payload().meta.flip,true);assert.equal(s.store.username,undefined);
  const a=app(t);a.replace('startAnalysis',()=>{});a.call('buildUI');
  await a.call('applyGame',{...s.payload(),analysis:null});
  assert.equal(a.state.flipped,true);assert.equal(a.state.players.b.name,'Julsgaard');
  assert.equal(a.state.playerKnown,false,'A perspective hint does not establish account ownership');
});

for(const [query,domFlip,expected] of [
  ['',false,false],['&flip=false',true,false],['&flip=true',false,true],
])test(`active import preserves explicit or displayed orientation: ${query||'DOM'}`,async t=>{
  const s=setup(t,perspectiveUrl+query);
  s.store['gamecache:chesscom:185657116394']={data:perspectiveGame};
  t.mock.method(chrome.tabs,'sendMessage',async()=>({gameId:'185657116394',flip:domFlip}));
  await analyzeActiveTab();assert.equal(s.payload().meta.flip,expected);
});

test('active-tab lookup can use player evidence without a content script or saved username',async t=>{
  const s=setup(t);s.store.library=[{pgn:'[Site "Chess.com"]\n[White "KnownPlayer"]\n[Black "Friend"]\n\n1. e4 e5',meta:{gameId:'other'}}];
  await analyzeActiveTab();assert.equal(s.opened.length,1);assert.equal(s.store.username,undefined);
});

test('pasted Chess.com URLs use history and preserve URL perspective',async t=>{
  const s=setup(t);s.store.library=[{pgn:'[Site "Chess.com"]\n[White "KnownPlayer"]\n[Black "Friend"]\n\n1. e4 e5',meta:{gameId:'other'}}];
  await analyzeChesscomUrl('https://www.chess.com/game/live/12345678?flip=true');
  assert.equal(s.payload().meta.flip,true);assert.equal(s.payload().source,'url');
});

test('pasted Chess.com URLs without player evidence explain the page and PGN recovery paths',async t=>{
  const s=setup(t);await assert.rejects(analyzeChesscomUrl('https://www.chess.com/game/live/12345678'),/Open this game on Chess.com.*paste its PGN/);
  assert.equal(s.opened.length,0);
});

test('a cached pasted game needs no username or network lookup',async t=>{
  const s=setup(t);s.store['gamecache:chesscom:12345678']={data:{pgn:'1. e4 e5',url:'https://www.chess.com/game/live/12345678'}};
  t.mock.method(globalThis,'fetch',async()=>{throw Error('Network should not be used');});
  await analyzeChesscomUrl('https://www.chess.com/game/live/12345678');assert.equal(s.opened.length,1);
});

test('a cached active-tab game needs no detected player or saved username',async t=>{
  const s=setup(t);s.store['gamecache:chesscom:12345678']={data:{pgn:'1. e4 e5',url:'https://www.chess.com/game/live/12345678'}};
  t.mock.method(globalThis,'fetch',async()=>{throw Error('Network should not be used');});
  await analyzeActiveTab();assert.equal(s.opened.length,1);
});

test('a Lichess page without a game reports it without asking for a reload', async t => {
  const s = setup(t, 'https://lichess.org/');
  t.mock.method(chrome.tabs, 'reload', async () => { throw Error('Lichess pages should not reload'); });
  await assert.rejects(analyzeActiveTab(''), error => {
    assert.notEqual(error.code, 'NO_GAME');
    assert.match(error.message, /No Lichess game found here/);
    return true;
  });
  assert.equal(s.opened.length, 0);
});

test('retry retains the original tab before and during the reload', async t => {
  const s = setup(t, 'https://lichess.org/');
  s.tabs.set(2, { id: 2, url: 'https://lichess.org/BBBBBBBB' });
  let originalError;
  try { await analyzeActiveTab(''); } catch (err) { originalError = err; }
  assert.equal(originalError.code, 'NO_LICHESS_GAME');
  s.activeId = 2;
  let reloaded;
  t.mock.method(chrome.tabs, 'reload', async id => {
    reloaded = id;
    s.tabs.get(1).url = 'https://lichess.org/AAAAAAAA';
    for (const fn of [...s.listeners]) fn(id, { status: 'complete' });
  });
  await reloadActiveAndAnalyze('', originalError.tabId);
  assert.equal(reloaded, 1);
  assert.equal(s.payload().meta.gameId, 'AAAAAAAA');
  assert.equal(s.listeners.size, 0);
});

test('a rejected reload immediately cleans up its listener', async t => {
  const s = setup(t);
  t.mock.method(chrome.tabs, 'reload', async () => { throw Error('Reload denied'); });
  await assert.rejects(reloadActiveAndAnalyze('', 1), /Reload denied/);
  assert.equal(s.listeners.size, 0);
});

test('a closed original tab never falls back to the active tab', async t => {
  const s = setup(t);
  s.tabs.set(2, { id: 2, url: 'https://lichess.org/BBBBBBBB' });
  s.tabs.delete(1); s.activeId = 2;
  await assert.rejects(reloadActiveAndAnalyze('', 1), /Tab closed/);
  assert.equal(s.opened.length, 0);
});

test('canceling a pending storage handoff cannot open a late analysis tab',async t=>{
  const s=setup(t),pending=deferred(),request=createImportRequest();t.after(()=>request.dispose());
  const set=chrome.storage.local.set;t.mock.method(chrome.storage.local,'set',async data=>{await pending.promise;await set(data);});
  const opening=openAnalysisTab({pgn:'1. e4'},{signal:request.signal});request.cancel();
  await assert.rejects(opening,error=>error.code==='IMPORT_CANCELLED');pending.resolve();await settle();
  assert.equal(s.opened.length,0);assert.equal(s.payload(),undefined);
});
test('canceling tab creation closes only that operation\'s late tab',async t=>{
  const s=setup(t),pending=deferred(),request=createImportRequest(),removed=[];t.after(()=>request.dispose());
  t.mock.method(chrome.tabs,'create',()=>pending.promise);chrome.tabs.remove=async id=>removed.push(id);
  const opening=openAnalysisTab({pgn:'1. e4'},{signal:request.signal});await settle();request.cancel();
  await assert.rejects(opening,error=>error.code==='IMPORT_CANCELLED');pending.resolve({id:99});await settle();
  assert.deepEqual(removed,[99]);assert.equal(s.payload(),undefined);
});

test('canceling a source lookup cannot open a late analysis or fallback tab', async t => {
  const s = setup(t), pending = deferred(), request = createImportRequest();
  t.after(() => request.dispose());
  t.mock.method(chrome.tabs, 'get', () => pending.promise);
  const opening = openAnalysisTab({pgn:'1. e4'}, {signal:request.signal, sourceTabId:1});
  await settle();request.cancel();
  await assert.rejects(opening, error => error.code === 'IMPORT_CANCELLED');
  pending.resolve(s.tabs.get(1));await settle();
  assert.equal(s.opened.length, 0);assert.equal(s.payload(), undefined);
});

test('blank workspace opens an extension tab without writing a game job',async t=>{
  const s=setup(t,'https://example.test/');await openBlankWorkspaceTab();
  assert.deepEqual(s.opened,[{url:'chrome-extension://test/analysis.html?workspace=blank'}]);assert.deepEqual(s.store,{});
});

test('canceling a blank launch removes its late tab without touching any game job',async t=>{
  const s=setup(t),pending=deferred(),request=createImportRequest(),removed=[];t.after(()=>request.dispose());
  s.store['job:keep']={pgn:'1. e4 e5'};chrome.tabs.create=()=>pending.promise;chrome.tabs.remove=async id=>{removed.push(id);};
  const opening=openBlankWorkspaceTab({signal:request.signal});request.cancel();
  await assert.rejects(opening,error=>error.name==='AbortError');pending.resolve({id:25});await settle();
  assert.deepEqual(removed,[25]);assert.equal(s.store['job:keep'].pgn,'1. e4 e5');
});

test('a Lichess game in a variant the engine cannot play is refused before a tab opens', async t => {
  const s = setup(t, 'https://lichess.org/AAAAAAAA');
  t.mock.method(globalThis, 'fetch', async () => ({ok: true, text: async () => '[Variant "Crazyhouse"]\n[Result "1-0"]\n\n1. d4 e6 2. Bf4 Nc6 3. e3 P@h3 1-0'}));
  await assert.rejects(analyzeActiveTab('saved-user'), error => error.code === 'UNSUPPORTED_VARIANT' && /^Crazyhouse games can't be reviewed/.test(error.message));
  assert.equal(s.opened.length, 0);
});

test('Chess.com Variants pages say why they cannot be imported, while Chess960 archive games open', async t => {
  const s = setup(t, 'https://www.chess.com/variants/king-of-the-hill/game/12345678');
  await assert.rejects(analyzeActiveTab('saved-user'), /^Error: King of the Hill games can't be reviewed/);
  await assert.rejects(analyzeChesscomUrl('https://www.chess.com/variants/king-of-the-hill/game/12345678'), /King of the Hill/);
  assert.equal(s.opened.length, 0);
  s.tabs.set(1, {id: 1, url: 'https://www.chess.com/game/live/12345678', index: 1, windowId: 10});
  const pgn = '[Variant "Chess960"]\n[SetUp "1"]\n[FEN "bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1"]\n[Result "1-0"]\n\n1. b3 Nc6 1-0';
  t.mock.method(globalThis, 'fetch', async () => ({ok: true, json: async () => ({games: [{url: 'https://www.chess.com/game/live/12345678', rules: 'chess960', pgn}]})}));
  await analyzeActiveTab('saved-user');
  assert.equal(s.opened.length, 1);
  assert.equal(s.payload().pgn, pgn);
});
