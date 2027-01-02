import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {Chess} from '../lib/chess.js';
import {previewGameKey} from '../lib/button-preview.js';
import {rankPlayers, rememberAnalyzedGame} from '../lib/player-history.js';

globalThis.chrome = {};
const {createButtonPreviewService} = await import('../lib/button-preview-service.js');
const {analyzeActiveTab, analyzeChesscomUrl, loadGameFromTab} = await import('../analyze-flow.js');
const source = readFileSync(new URL('../content.js', import.meta.url), 'utf8');
const path = '/game/computer/12345678';
const key = 'chesscom:computer:12345678';

// Reduced from the computer replay sidebar. The time labels are siblings of
// the moves and must never be treated as plies even though they have data-ply.
function page(t, route = path) {
  const url = 'https://www.chess.com' + route;
  const dom = new JSDOM(`
    <div class="player-top"><div class="cc-user-username-component">Martin</div></div>
    <wc-chess-board class="flipped"></wc-chess-board>
    <div class="player-bottom"><div class="cc-user-username-component">Alice</div></div>
    <div id="board-layout-sidebar"><div class="sidebar-content">
      <wc-simple-move-list class="move-list">
        <div class="main-line-row move-list-row" data-whole-move-number="1">1.
          <div class="node white-move main-line-ply" data-node="0-0"><span class="node-highlight-content">f3 </span></div>
          <div class="node black-move main-line-ply" data-node="0-1"><span class="node-highlight-content">e5 </span></div>
          <div data-ply="1">1.9s</div>
        </div>
        <div class="variation"><div class="node">c5</div></div>
        <div class="main-line-row move-list-row" data-whole-move-number="2">2.
          <div class="node white-move main-line-ply" data-node="0-2"><span class="node-highlight-content">g4 </span></div>
          <div class="node black-move main-line-ply" data-node="0-3"><span class="node-highlight-content"><span data-figurine="Q"></span>h4# </span></div>
        </div>
        <div class="main-line-row move-list-row result-row"><span class="game-result">0-1 </span></div>
      </wc-simple-move-list>
      <div class="game-review-buttons-component"><a href="/analysis${path}?tab=review">Game Review</a></div>
    </div></div>`, {url, runScripts:'outside-only'});
  const w = dom.window, store = {}, opened = [], sent = [];
  t.after(() => w.close());
  w.console = {log(){},warn(){}};
  let listen, context;
  w.ChessReviewButtonPreview = {register(btn, label, read) {context = read;}, refresh(){}};
  const tab = {id:1, url};
  w.chrome = {
    runtime:{getURL:p=>p, onMessage:{addListener:fn=>{listen=fn;}},
      async sendMessage(message) {sent.push(message); return {ok:true};}},
    tabs:{async query(){return [tab];}, async get(){return tab;}, async create(data){opened.push(data);},
      async sendMessage(id, message){let reply; listen(message, {}, value=>{reply=structuredClone(value);}); return reply;}},
    storage:{local:{async get(){return store;}, async set(data){Object.assign(store,data);}}},
  };
  Object.assign(chrome, w.chrome);
  t.mock.method(globalThis, 'fetch', async () => {throw Error('unexpected network lookup');});
  w.eval(source);
  return {w, doc:w.document, store, opened, sent, context, job:()=>Object.entries(store).find(([k])=>k.startsWith('job:'))?.[1]};
}

test('finished bot game uses the same validated local moves for button preview and full review', async t => {
  const p = page(t);
  p.store['gamecache:chesscom:12345678'] = {data:{pgn:'1. d4 d5',url:'https://www.chess.com/game/live/12345678'}};
  assert.equal(p.context().key, key);
  assert.equal(previewGameKey(p.w.location.href), key);
  const service = createButtonPreviewService({api:chrome, loadGame:loadGameFromTab,
    runPreview:async () => ({version:1,estimated:true,accuracy:{w:45,b:95}})});
  const preview = await service.get(1,key);
  assert.equal(preview.ok,true);
  assert.deepEqual(preview.players,{w:'Martin',b:'Alice'});
  assert.equal(p.opened.length,0);
  p.doc.querySelector('.chess-analyzer-free-review').click();
  assert.equal(p.sent.at(-1).type,'freeGameReview');
  await analyzeActiveTab();
  const job = p.job(), game = new Chess();
  game.loadPgn(job.pgn,{strict:true});
  assert.deepEqual(game.history(),['f3','e5','g4','Qh4#']);
  assert.equal(game.getHeaders().Result,'0-1');
  assert.equal(job.meta.flip,true);
  assert.equal(job.meta.gameId,'computer:12345678');
  assert.equal(job.meta.url,p.w.location.href);
  assert.equal(p.opened.length,1);
  await rememberAnalyzedGame(job,chrome.storage.local);
  assert.equal(p.store['playerHistory:v1'],undefined);
  assert.deepEqual(rankPlayers({library:[job]},'chesscom'),[]);
  assert.equal(fetch.mock.callCount(),0);
});

// Chess.com plays Coach games with the bot controller and score sheet, but on
// /play/coach, then /game/coach/<id> with a matching review link.
test('a finished Coach game is read from the page like a bot game, under its own key',async t=>{
  const route = '/game/coach/12345678', coachKey = 'chesscom:coach:12345678', p = page(t,route);
  p.doc.querySelector('.game-review-buttons-component a').href = '/analysis' + route + '/review';
  assert.equal(p.context().key,coachKey);
  assert.equal(previewGameKey(p.w.location.href),coachKey);
  const service = createButtonPreviewService({api:chrome, loadGame:loadGameFromTab,
    runPreview:async () => ({version:1,estimated:true,accuracy:{w:45,b:95}})});
  assert.equal((await service.get(1,coachKey)).ok,true);
  await analyzeActiveTab();
  const job = p.job(), game = new Chess();
  game.loadPgn(job.pgn,{strict:true});
  assert.deepEqual(game.history(),['f3','e5','g4','Qh4#']);
  assert.equal(game.getHeaders().Event,'Play vs Coach');
  assert.equal(game.getHeaders().Link,'https://www.chess.com' + route);
  assert.equal(job.meta.gameId,'coach:12345678');
  await rememberAnalyzedGame(job,chrome.storage.local);
  assert.equal(p.store['playerHistory:v1'],undefined);
  // The same number on a bot game is a different game.
  await assert.rejects(analyzeChesscomUrl('https://www.chess.com' + path),{code:'COMPUTER_GAME'});
  await analyzeChesscomUrl('https://www.chess.com' + route);
  assert.equal(p.opened.length,2);
  p.doc.querySelector('.game-review-buttons-component a').href = '/analysis' + path + '/review';
  assert.equal(p.context().transition,true);
  await assert.rejects(analyzeActiveTab(),{code:'COMPUTER_GAME'});
  assert.equal(fetch.mock.callCount(),0);
});

test('a Coach game without an ID yet is read from /play/coach, and only once finished',async t=>{
  const p = page(t,'/play/coach');
  p.doc.querySelector('.game-review-buttons-component a').removeAttribute('href');
  await analyzeActiveTab();
  assert.equal(p.job().meta.gameId,'');
  assert.match(p.job().pgn,/\[Event "Play vs Coach"\]/);
  p.doc.querySelector('.game-result').remove();
  await assert.rejects(analyzeActiveTab(),{code:'COMPUTER_GAME'});
  assert.equal(p.opened.length,1);
  assert.equal(fetch.mock.callCount(),0);
});

test('a guest rematch without an ID ignores the stale tab URL and needs no reload',async t=>{
  const p = page(t);
  p.w.history.replaceState({}, '', '/play/computer');
  p.doc.querySelector('a').removeAttribute('href');
  p.doc.querySelector('wc-chess-board').classList.remove('flipped');
  p.doc.querySelector('[data-node="0-3"]').remove();
  p.doc.querySelector('.game-result').textContent = '½ – ½';
  await analyzeActiveTab();
  assert.equal(p.job().meta.gameId,'');
  assert.match(p.job().pgn,/\[White "Alice"\]/);
  assert.match(p.job().pgn,/2\. g4 1\/2-1\/2/);
  assert.equal(fetch.mock.callCount(),0);
});

test('a pasted computer link can only use the matching open game, including its requested orientation',async t=>{
  const p = page(t, '/analysis' + path + '?tab=review');
  await assert.rejects(analyzeChesscomUrl('https://www.chess.com/game/computer/87654321'),{code:'COMPUTER_GAME'});
  await analyzeChesscomUrl('https://www.chess.com' + path + '?flip=false');
  assert.equal(p.opened.length,1);
  assert.equal(p.job().meta.flip,false);
  assert.match(p.job().pgn,/\[White "Martin"\]/);
  assert.equal(fetch.mock.callCount(),0);
});

test('rejects ongoing, incomplete, ambiguous or inconsistent games without fetching a live game',async t=>{
  const p = page(t), list = p.doc.querySelector('wc-simple-move-list');
  const original = list.innerHTML;
  for (const change of [
    () => list.querySelector('.game-result').remove(),
    () => list.querySelector('.game-result').textContent = '*',
    () => list.querySelector('.game-result').textContent = '1-0',
    () => list.querySelector('[data-node="0-0"]').remove(),
    () => list.querySelector('[data-node="0-2"]').textContent = 'g9',
    () => list.append(list.querySelector('.result-row').cloneNode(true)),
    () => p.doc.querySelector('a').href = '/analysis/game/computer/87654321',
  ]) {
    list.innerHTML = original;
    change();
    await assert.rejects(analyzeActiveTab(),{code:'COMPUTER_GAME'});
  }
  assert.equal(p.context().transition,true);
  await assert.rejects(analyzeChesscomUrl(p.w.location.href),{code:'COMPUTER_GAME'});
  assert.equal(p.opened.length,0);
  assert.equal(fetch.mock.callCount(),0);
});

test('the same move list on a live game never enters the computer importer',async t=>{
  page(t,'/game/live/12345678');
  const info = await chrome.tabs.sendMessage(1,{type:'getGameInfo'});
  assert.equal('computerGame' in info,false);
  await assert.rejects(loadGameFromTab(1,{previewKey:key}),/Game changed/);
  assert.equal(fetch.mock.callCount(),0);
});
