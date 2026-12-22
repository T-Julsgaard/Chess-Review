import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
import {createImportRequest,fetchImport,importDelay,waitImport} from '../lib/import-request.js';
import {deferred,settle} from './helpers/app.mjs';

for(const phase of ['headers','body'])test(`import cancellation releases stalled ${phase} and permits a retry`,async t=>{
  const stalled=deferred(),request=createImportRequest();t.after(()=>request.dispose());
  t.mock.method(globalThis,'fetch',async()=>phase==='headers'?stalled.promise:{ok:true,text:()=>stalled.promise});
  const work=(async()=>{const response=await fetchImport('https://example.test',{signal:request.signal});return response.text();})();
  await settle();request.cancel();await assert.rejects(work,error=>error.code==='IMPORT_CANCELLED');
  stalled.resolve(phase==='headers'?{ok:true,text:async()=> 'late'}:'late');await settle();
  t.mock.method(globalThis,'fetch',async()=>({ok:true,text:async()=> 'retry'}));
  assert.equal(await (await fetchImport('https://example.test')).text(),'retry');
});
test('overall budget aborts pending browser work and retry delays',async t=>{
  const request=createImportRequest(undefined,10);t.after(()=>request.dispose());
  await assert.rejects(waitImport(new Promise(()=>{}),request.signal),error=>error.code==='IMPORT_TIMEOUT');
  const next=createImportRequest();t.after(()=>next.dispose());const delay=importDelay(60000,next.signal);next.cancel();
  await assert.rejects(delay,error=>error.code==='IMPORT_CANCELLED');
});

for(const [file,url,html,selector] of [
  ['content.js','https://www.chess.com/game/live/12345678','<div class="game-over-modal-shell-buttons"><a href="/analysis?tab=review">Review</a><div class="game-over-secondary-actions-row-component"></div></div>','.chess-analyzer-free-review'],
  ['lichess-content.js','https://lichess.org/AAAAAAAA','<div class="rcontrols"><div class="follow-up"><a class="fbt">Analysis board</a></div></div>','.chess-analyzer-review'],
]){
  function content(t){
    const dom=new JSDOM(html,{url,runScripts:'outside-only'}),w=dom.window,sent=[],jobs=[];t.after(()=>w.close());
    w.TextDecoder=TextDecoder;w.console={log(){},info(){},warn(){}};w.setTimeout=()=>0;
    w.fetch=async()=>{throw Error('No logo needed');};
    w.chrome={runtime:{getURL:p=>p,onMessage:{addListener(){}},sendMessage:message=>{const job=deferred();sent.push(message);jobs.push(job);return job.promise;}}};
    w.eval(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));return {w,sent,jobs};
  }
  test(`${file}: late shared fragments deduplicate, retain failed delivery and preserve history state`,async t=>{
    const {w,sent,jobs}=content(t);const fragment='#gambit='+Buffer.from(JSON.stringify({pgn:'1. e4 e5'})).toString('base64');
    w.history.replaceState({kept:true},'',fragment);w.dispatchEvent(new w.HashChangeEvent('hashchange'));w.dispatchEvent(new w.HashChangeEvent('hashchange'));
    assert.equal(sent.length,1);assert.equal(w.location.hash,fragment);jobs[0].resolve({ok:false});await settle();assert.equal(w.location.hash,fragment);
    w.dispatchEvent(new w.HashChangeEvent('hashchange'));assert.equal(sent.length,2);jobs[1].resolve({ok:true});await settle();assert.equal(w.location.hash,'');assert.equal(w.history.state.kept,true);
  });
  test(`${file}: review button remains busy until completion without a five-second reset`,async t=>{
    const {w,sent,jobs}=content(t),button=w.document.querySelector(selector);assert.ok(button);button.click();await settle();
    assert.equal(button.disabled,true);assert.equal(sent[0].gameKey,url);jobs[0].resolve({ok:false,error:'Offline'});await settle();assert.equal(button.disabled,false);
    if(file==='lichess-content.js'){
      assert.match(button.textContent,/Couldn't open review/);assert.equal(button.title,'Offline');
      button.click();assert.equal(button.title,'');assert.equal(button.disabled,true);
      jobs[1].resolve({ok:true});await settle();assert.equal(button.disabled,false);assert.match(button.textContent,/Analyze with Chess Review/);
    }
  });
}
test('background joins same-game requests, cancels replaced games, and acknowledges shares only after tab handoff',async t=>{
  let listener;const calls=[],shares=[],errors=[];
  const context=vm.createContext({console,createImportRequest,waitImport,checkImport:signal=>{if(signal.aborted)throw signal.reason;},setTimeout,clearTimeout,
    browserAPI:{runtime:{onInstalled:{addListener(){}},onMessage:{addListener(fn){listener=fn;}}},commands:{onCommand:{addListener(){}}},storage:{local:{async get(){return {};},async set(value){errors.push(value);}}}},
    resetSettingsForRelease:async()=>{},reloadActiveAndAnalyze:async()=>{},
    createButtonPreviewService:()=>({cancel(){},get:async()=>({ok:false})}),createPreviewRunner:()=>()=>{},loadGameFromTab:()=>{},isSupportedChessUrl:()=>false,
    analyzeActiveTab:(_user,tab,{signal})=>{const work=deferred();calls.push({tab,signal,work});return waitImport(work.promise,signal);},
    openAnalysisTab:(payload,options)=>{const work=deferred();shares.push({payload,options,work});return work.promise;},
  });
  vm.runInContext(fs.readFileSync(new URL('../background.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,''),context);
  const send=message=>new Promise(resolve=>assert.equal(listener(message,{tab:{id:7}},resolve),true));
  const a=send({type:'freeGameReview',gameKey:'A'}),b=send({type:'freeGameReview',gameKey:'A'});await settle();assert.equal(calls.length,1);
  const c=send({type:'freeGameReview',gameKey:'B'});await settle();assert.equal(calls.length,2);assert.equal(calls[0].signal.aborted,true);assert.equal((await a).ok,false);assert.equal((await b).ok,false);
  calls[1].work.resolve();assert.equal((await c).ok,true);assert.equal(errors.length,0);
  let acknowledged=false;const share=send({type:'openShared',payload:{pgn:'1. e4'}}).then(value=>{acknowledged=true;return value;});await settle();assert.equal(acknowledged,false);
  assert.equal(shares[0].options.sourceTabId,7);
  shares[0].work.resolve();assert.equal((await share).ok,true);
});

test('a pending review blocks competing previews and a successful retry clears only its own popup error',async()=>{
  let listener, previews = 0, review = deferred();
  const storage = {}, sender = {frameId:0,tab:{id:7,url:'https://www.chess.com/game/12345678'}};
  const context = vm.createContext({console, createImportRequest, checkImport:signal=>signal.throwIfAborted(),
    browserAPI:{runtime:{onInstalled:{addListener(){}},onMessage:{addListener(fn){listener=fn;}}},commands:{onCommand:{addListener(){}}},
      storage:{local:{async get(){return {...storage};},async set(value){Object.assign(storage,value);},async remove(keys){for(const key of keys) delete storage[key];}}}},
    createButtonPreviewService:()=>({cancel(){},get:async()=>{previews++;return {ok:true};}}),
    createPreviewRunner:()=>()=>{},loadGameFromTab:()=>{},isSupportedChessUrl:()=>true,
    analyzeActiveTab:()=>review.promise,
  });
  vm.runInContext(fs.readFileSync(new URL('../background.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,''),context);
  const send = type => new Promise(resolve => listener({type,key:'chesscom:12345678'},sender,resolve));
  const first = send('freeGameReview');
  assert.equal((await send('buttonPreview')).ok, false);
  assert.equal(previews, 0);
  review.reject(Object.assign(Error('Missing'), {code:'ARCHIVE_MISS'}));
  assert.equal((await first).code, 'ARCHIVE_MISS');
  assert.equal(storage.pendingError, 'Missing');
  review = deferred();
  review.resolve();
  sender.tab.id = 8;
  await send('freeGameReview');
  assert.equal(storage.pendingError, 'Missing');
  sender.tab.id = 7;
  assert.equal((await send('freeGameReview')).ok, true);
  assert.equal(storage.pendingError, undefined);
  assert.equal((await send('buttonPreview')).ok, true);
});

test('preview messages require a supported top-level page, including Lichess metadata fallback routes',async()=>{
  let listener;const calls=[];
  const context=vm.createContext({console,
    browserAPI:{runtime:{onInstalled:{addListener(){}},onMessage:{addListener(fn){listener=fn;}}},commands:{onCommand:{addListener(){}}}},
    createButtonPreviewService:()=>({cancel(...args){calls.push(['cancel',...args]);},async get(...args){calls.push(['get',...args]);return {ok:true};}}),
    createPreviewRunner:()=>()=>{},loadGameFromTab:()=>{},isSupportedChessUrl:url=>/^https:\/\/(?:www\.)?(?:chess\.com|lichess\.org)\//.test(url),
  });
  vm.runInContext(fs.readFileSync(new URL('../background.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,''),context);
  const message={type:'buttonPreview',key:'lichess:AAAAAAAA'};
  for(const sender of [{frameId:1,tab:{id:7},url:'https://lichess.org/AAAAAAAA'},
    {frameId:0,tab:{id:7},url:'https://lichess.org.example.com/AAAAAAAA'},
    {frameId:0,url:'https://lichess.org/AAAAAAAA'}]) {
    assert.equal(listener(message,sender,()=>{}),undefined);
  }
  assert.equal(calls.length,0);
  const result=await new Promise(resolve=>assert.equal(listener(message,{frameId:0,tab:{id:7},url:'https://lichess.org/future/game/AAAAAAAA'},resolve),true));
  assert.equal(result.ok,true);assert.deepEqual(calls,[['get',7,'lichess:AAAAAAAA']]);
});

for (const offscreen of [false, true]) test(`profile engine accepts the extension review tab and rejects content scripts (${offscreen ? 'Chrome offscreen' : 'Firefox background'})`, async () => {
  let listener; const jobs = [], forwarded = [];
  const runtime = {id: 'review-extension', getURL: path => 'chrome-extension://review-extension/' + path,
    onInstalled: {addListener() {}}, onMessage: {addListener(fn) { listener = fn; }},
    async sendMessage(message) { forwarded.push(message); return {ok: true}; }};
  const context = vm.createContext({console,
    browserAPI: {runtime, ...(offscreen ? {offscreen: {createDocument() {}}} : {}), commands: {onCommand: {addListener() {}}}, storage: {local: {}}},
    createButtonPreviewService: () => ({}), createPreviewRunner: () => Object.assign(() => {}, {async ensureDocument() {}}),
    createProfileStore: () => ({}), createProfileEngineHost: () => ({async start(job) {jobs.push(job); return {ok: true};}}), loadProfilePgn() {}, loadGameFromTab() {},
  });
  vm.runInContext(fs.readFileSync(new URL('../background.js', import.meta.url), 'utf8').replace(/^import .*;\r?\n/gm, ''), context);
  const message = {type: 'profileEngine', action: 'start', job: {rows: [{id: '1'}]}};
  for (const sender of [{id: runtime.id, tab: {id: 1}, url: 'https://www.chess.com/game/live/1'},
    {id: 'other-extension', tab: {id: 1}, url: runtime.getURL('analysis.html')},
    {id: runtime.id, url: runtime.getURL('analysis.html.fake')}]) assert.equal(listener(message, sender, () => {}), undefined);
  const response = await new Promise(resolve => assert.equal(listener(message, {id: runtime.id, tab: {id: 7}, url: runtime.getURL('analysis.html') + '#game'}, resolve), true));
  assert.equal(response.ok, true);
  if (offscreen) {assert.equal(forwarded.length, 1); assert.equal(forwarded[0].target, 'profile-engine-host');}
  else assert.deepEqual(jobs, [message.job]);
});

test('only the offscreen host can use the profile data bridge', async () => {
  let listener; const calls = [];
  const runtime = {id: 'review', getURL: path => 'chrome-extension://review/' + path, onInstalled: {addListener() {}}, onMessage: {addListener(fn) {listener = fn;}}};
  const context = vm.createContext({console, browserAPI: {runtime, storage: {local: {}}, commands: {onCommand: {addListener() {}}}},
    createButtonPreviewService: () => ({}), createPreviewRunner: () => () => {}, loadGameFromTab() {},
    createProfileStore: () => ({async saveJob(job) {calls.push(job); return 'saved';}}), loadProfilePgn: async () => 'PGN',
  });
  vm.runInContext(fs.readFileSync(new URL('../background.js', import.meta.url), 'utf8').replace(/^import .*;\r?\n/gm, ''), context);
  const message = {type: 'profileHostData', action: 'saveJob', args: [{status: 'done'}]};
  for (const sender of [{id: runtime.id, url: 'https://chess.com/'}, {id: runtime.id, url: runtime.getURL('preview.html'), tab: {id: 1}}]) assert.equal(listener(message, sender, () => {}), undefined);
  const sender = {id: runtime.id, url: runtime.getURL('preview.html')};
  const send = message => new Promise(resolve => assert.equal(listener(message, sender, resolve), true));
  assert.equal((await send(message)).value, 'saved'); assert.deepEqual(calls, message.args);
  assert.equal((await send({...message, action: 'deleteAll'})).ok, false, 'the bridge only exposes the host operations');
});
