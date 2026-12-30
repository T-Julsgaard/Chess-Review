import test from 'node:test';
import assert from 'node:assert/strict';
import {previewGameKey, savedButtonSummary, reviewButtonSummary, highlightCategories} from '../lib/button-preview.js';
import {finishedPreviewGame, PreviewPositions, analyseButtonPreview} from '../lib/preview-analysis.js';
import {createButtonPreviewService, storedPreview, rememberedPreviews, BUTTON_PREVIEW_CACHE_KEY} from '../lib/button-preview-service.js';
import {createPreviewRunner} from '../lib/preview-runner.js';

const pgn = '[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0';
const key = 'chesscom:12345678', url = 'https://www.chess.com/game/live/12345678';
const payload = {pgn,meta:{url}};
const summary = {version:3,estimated:true,accuracy:{w:90,b:80},counts:{w:{best:1},b:{miss:1}},totals:{w:{best:90},b:{miss:14}}};
const deferred = () => {let resolve; const promise = new Promise(r => {resolve = r;}); return {promise,resolve};};
const tick = () => new Promise(resolve => setImmediate(resolve));

test('preview keys cover both platforms and player tokens without cross-platform collisions', () => {
  for (const path of ['/game/12345678','/game/daily/12345678','/analysis/game/live/12345678/review?flip=1']) {
    assert.equal(previewGameKey('https://www.chess.com'+path),key);
  }
  for (const path of ['/12345678','/game/12345678abcd/black/analysis']) {
    assert.equal(previewGameKey('https://lichess.org'+path),'lichess:12345678');
  }
  for (const bad of ['http://lichess.org/12345678','https://lichess.org.example.com/12345678',
    'https://lichess.org/analysis','https://lichess.org/study/12345678','https://www.chess.com/member/12345678','no URL']) {
    assert.equal(previewGameKey(bad),null);
  }
});

test('only complete standard games can enter the preview engine', () => {
  assert.deepEqual(finishedPreviewGame(pgn),{moves:['e2e4','e7e5','g1f3','b8c6'],players:{w:'Alice',b:'Bob'}});
  for (const bad of [pgn.replaceAll('1-0','*'), '1. e4 e5', pgn.replace('e4','e9'),
    '[Variant "Chess960"]\n'+pgn, '[SetUp "1"]\n'+pgn, ' '.repeat(150001)]) {
    assert.throws(() => finishedPreviewGame(bad));
  }
});

test('preview histories retain legal move prefixes and reject mutated or foreign histories', () => {
  const prepared = new PreviewPositions(finishedPreviewGame(pgn).moves);
  assert.equal(prepared.roots.length,4);
  for (let i=0;i<4;i++) {
    const root = prepared.roots[i];
    assert.equal(root.history.moves.length,i);
    assert.ok(prepared.command(root.fen,root.history).endsWith(i ? root.history.moves.join(' ') : root.history.initialFen));
    assert.throws(() => prepared.command(root.fen,{...root.history}));
    assert.throws(() => root.history.moves.push('a2a3'));
  }
  assert.throws(() => prepared.command('wrong FEN',prepared.roots[0].history));
  assert.throws(() => new PreviewPositions(['e2e5']));
});

function fakeEngine() {
  return {calls:[],stopped:0, async setOptions(options){this.options=options;},
    async analyse(fen,depth,lines,history,progress,options) {
      this.calls.push({fen,depth,lines,history,options});
      return {bestmove:options.searchMove || 'a2a3',score:{cp:options.searchMove ? -50 : 50}};
    },terminate(){this.stopped++;}};
}
const calibration = {quality:{outcome:{slopePerPawn:1},choice:{temperature:5}}};
test('preview covers both sides at depth 8, scores played moves at the same root and returns no full-review evidence', async () => {
  const engine=fakeEngine();
  const result=await analyseButtonPreview(pgn,{createEngine:()=>engine,loadCalibration:async()=>calibration});
  assert.equal(result.estimated,true); assert.equal(result.version,3);
  assert.deepEqual(result.players,{w:'Alice',b:'Bob'});
  assert.ok(result.accuracy.w>0 && result.accuracy.w<100);
  assert.equal(result.accuracy.w,result.accuracy.b);
  assert.equal(engine.calls.length,8); assert.equal(engine.stopped,1);
  assert.equal(engine.options.Hash,16);
  for (let i=0;i<8;i+=2) {
    const best=engine.calls[i], played=engine.calls[i+1];
    assert.equal(best.fen,played.fen); assert.equal(best.history,played.history);
    assert.equal(best.depth,8); assert.equal(best.options.requireExact,true); assert.equal(best.options.cold,false);
    assert.equal(played.options.searchMove,finishedPreviewGame(pgn).moves[i/2]);
  }
  assert.deepEqual(result.counts,{w:{blunder:2},b:{miss:2}});
  assert.deepEqual(Object.keys(result).sort(),['accuracy','counts','estimated','players','totals','version']);
});

test('one-line highlights skip book moves, count missed mate and never award special grades',async()=>{
  const {moves}=finishedPreviewGame(pgn), {roots}=new PreviewPositions(moves);
  const book={[roots[0].after.split(' ',4).join(' ')]:0};
  const engine=fakeEngine();
  engine.analyse=async (fen,depth,lines,history,progress,options)=>{
    const i=history.moves.length;
    if(i===1 && !options.searchMove)return {bestmove:'a7a5',score:{mate:3}};
    return {bestmove:moves[i],score:{cp:0}};
  };
  const result=await analyseButtonPreview(pgn,{createEngine:()=>engine,loadCalibration:async()=>calibration,loadBook:async()=>book});
  assert.deepEqual(result.counts,{w:{best:1},b:{miss:1,best:1}});
});

test('saved counts and grade totals follow the actual mover and exclude opening theory',()=>{
  const positions=[{},...['b','w','b','w','b','b','b','b'].map(color=>({color}))];
  const saved=reviewButtonSummary(summary.accuracy,positions,[null,'brilliant','book','great','best','best','miss','blunder','best'],
    [null,10,null,9.7,9,9,3.8,1.3,9]);
  assert.deepEqual(saved.counts,{w:{best:1},b:{brilliant:1,great:1,best:2,miss:1,blunder:1}});
  assert.deepEqual(saved.totals,{w:{best:90},b:{brilliant:100,great:97,best:180,miss:38,blunder:13}});
});
test('highlights keep severe moves, reward frequent categories, and always fill three slots',()=>{
  const picks=(counts,limit=5,estimated=false)=>highlightCategories(counts,estimated).filter(item=>item.rank<=limit).map(item=>item.key);
  const busy={brilliant:1,great:1,best:15,excellent:14,good:16,inacc:4,mistake:2,miss:1,blunder:1};
  assert.deepEqual(picks(busy,3),['brilliant','best','blunder']);
  assert.deepEqual(picks(busy),['brilliant','great','best','excellent','blunder']);
  assert.deepEqual(picks({...busy,mistake:10},3,true),['best','mistake','blunder']);
  assert.deepEqual(picks({excellent:2,good:1}),['best','excellent','good']);
  assert.deepEqual(picks({best:0,great:2.5,blunder:-1,miss:Infinity,brilliant:'1'}),['best','mistake','blunder']);
});
test('ordinary categories and numerical grades use the same paired preview searches',async()=>{
  const engine=fakeEngine();
  engine.analyse=async (fen,depth,lines,history,progress,options)=>{
    const cp=options.searchMove ? -[4,14,30,50][history.moves.length] : 0;
    return {bestmove:options.searchMove || 'a2a3',score:{cp}};
  };
  const result=await analyseButtonPreview(pgn,{createEngine:()=>engine,loadCalibration:async()=>calibration,loadBook:async()=>({})});
  assert.deepEqual(result.counts,{w:{excellent:1,inacc:1},b:{good:1,mistake:1}});
  assert.deepEqual(result.totals,{w:{excellent:80,inacc:40},b:{good:60,mistake:27}});
});

for (const stage of ['calibration','options','analysis']) test(`preview cancels a stalled ${stage} and terminates its worker`,async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const engine=fakeEngine();
  let stalled=false;
  const stall=()=>{stalled=true;return new Promise(()=>{});};
  if(stage==='options') engine.setOptions=stall;
  if(stage==='analysis') engine.analyse=stall;
  const failure=assert.rejects(analyseButtonPreview(pgn,{budgetMs:6000,createEngine:()=>engine,
    loadCalibration:()=>stage==='calibration' ? stall() : Promise.resolve(calibration)}),{code:'IMPORT_TIMEOUT'});
  await tick();
  assert.equal(stalled,true);
  t.mock.timers.tick(6000);
  await failure;
  assert.ok(engine.stopped>=1);
});

test('preview rejects live games and already canceled requests before creating a worker', async () => {
  let workers=0; const createEngine=()=>{workers++;return fakeEngine();};
  const controller=new AbortController();controller.abort();
  await assert.rejects(analyseButtonPreview(pgn,{signal:controller.signal,createEngine}));
  await assert.rejects(analyseButtonPreview(pgn.replaceAll('1-0','*'),{createEngine}));
  assert.equal(workers,0);
});

test('saved summaries require the exact game, PGN and valid scores and omit all legacy move counts', () => {
  const record={url,pgn,meSide:'b',myAcc:80,opAcc:90};
  assert.deepEqual(savedButtonSummary(record,payload,key),{version:3,key,estimated:false,accuracy:{b:80,w:90}});
  assert.equal(savedButtonSummary({...record,pgn:pgn+' '},payload,key),null);
  assert.equal(savedButtonSummary({...record,url:'https://lichess.org/12345678'},payload,key),null);
  assert.equal(savedButtonSummary({...record,myAcc:NaN},payload,key),null);
  const counts={w:{brilliant:1,great:2},b:{brilliant:0,great:1}};
  assert.equal(Object.hasOwn(savedButtonSummary({...record,buttonSummary:{version:1,accuracy:{w:90,b:80},counts}},payload,key),'counts'),false);
});

function service(overrides={}) {
  const reads=[],loads=[],runs=[];
  const api={storage:{local:{async get(name){reads.push(name);return {library:[]};}}}};
  const instance=createButtonPreviewService({api,
    loadGame:async(...args)=>{loads.push(args);return payload;},
    runPreview:async(...args)=>{runs.push(args);return summary;},...overrides});
  return {...instance,reads,loads,runs};
}
test('all button placements in a tab share one import; completed previews are cached across tabs without writes',async () => {
  const s=service();const results=await Promise.all([s.get(1,key),s.get(1,key)]);
  assert.deepEqual(results[0],results[1]); assert.equal(s.loads.length,1); assert.equal(s.runs.length,1);
  assert.equal((await s.get(2,key)).ok,true);assert.equal(s.runs.length,1);
  assert.deepEqual(s.reads,[['identity:v1','playerHistory:v1','library','buttonPreviewCache:v1'],['identity:v1','playerHistory:v1','library','buttonPreviewCache:v1']]);
});
test('the resolved identity marks its own side on fresh, cached and saved previews',async () => {
  // Alice faced three different opponents with a two-game lead, so she is the learned account.
  const history={'playerHistory:v1':{chesscom:['Bob','Carol','Dave'].map((opponent,i)=>({site:'chesscom',id:String(i+1),white:'Alice',black:opponent}))}};
  let library=[];
  const s=service({api:{storage:{local:{get:async()=>({...history,library})}}}});
  assert.deepEqual([(await s.get(1,key)).me,(await s.get(1,key)).meSource],['w','history']);
  assert.equal((await s.get(2,key)).me,'w','cached result still carries identity');
  library=[{url,pgn,buttonSummary:{version:1,accuracy:summary.accuracy}}];
  assert.equal((await s.get(3,key)).me,'w','saved summary carries identity');
});
test('the page-reported signed-in account outranks history in the preview',async () => {
  const history={'playerHistory:v1':{chesscom:['Bob','Carol','Dave'].map((opponent,i)=>({site:'chesscom',id:String(i+1),white:'Alice',black:opponent}))}};
  const loaded={...payload,meta:{...payload.meta,perspective:{account:'Bob'}}};
  const s=service({loadGame:async()=>loaded,api:{storage:{local:{get:async()=>history}}}});
  const result=await s.get(1,key);assert.equal(result.me,'b');assert.equal(result.meSource,'account');
});
test('accuracy-only reviews use a cached preview for counts and preserve saved scores',async () => {
  const counts={w:{brilliant:1,great:2},b:{brilliant:0,great:0}};
  const api={storage:{local:{get:async()=>({library:[{url,pgn,buttonSummary:{version:1,accuracy:{w:98,b:75},counts}}]})}}};
  const s=service({api});
  const result=await s.get(1,key);
  assert.equal(result.estimated,true);assert.equal(result.accuracy.w,98);
  assert.deepEqual(result.highlights.w.map(item=>item.name),['Best','Mistake','Blunder']);
  await s.get(2,key);assert.equal(s.runs.length,1);
  const fallback=await service({api,runPreview:async()=>{throw Error('timeout');}}).get(1,key);
  assert.equal(fallback.estimated,false);assert.equal(fallback.accuracy.w,98);
});
test('saved highlights supersede the estimate and send only selected counts and average grades',async()=>{
  const library=[];
  const s=service({api:{storage:{local:{get:async()=>({library})}}}});
  assert.equal((await s.get(1,key)).highlights.w[0].name,'Best');
  library.push({url,pgn,buttonSummary:{version:3,accuracy:summary.accuracy,counts:{w:{brilliant:2,great:1,best:3,miss:2},b:{}},totals:{w:{miss:43,great:98}}}});
  const result=await s.get(1,key);
  assert.equal(result.estimated,false);assert.equal(s.runs.length,1);
  assert.deepEqual(result.highlights.w.map(h=>[h.name,h.count,h.grade]),[['Brilliant',2,'10.0'],['Great',1,'9.8'],['Best',3,'9.0'],['Miss',2,'2.2']]);
  assert.equal(result.highlights.b.length,3);assert.ok(result.highlights.b.every(h=>h.count===0 && h.grade===null));
  assert.ok(!result.counts && !result.totals);
});
test('older count-only records keep verified grades and omit unavailable averages',async()=>{
  const saved={version:2,accuracy:summary.accuracy,counts:{w:{best:4,blunder:2},b:{}}};
  const s=service({api:{storage:{local:{get:async()=>({library:[{url,pgn,buttonSummary:saved}]})}}}});
  const result=await s.get(1,key);
  assert.equal(s.runs.length,0);
  assert.deepEqual(result.highlights.w.map(h=>[h.name,h.count,h.grade]),[['Best',4,'9.0'],['Miss',0,null],['Blunder',2,null]]);
});
test('live PGNs and game-identity mismatches never start a preview worker',async () => {
  for(const loaded of [{...payload,pgn:pgn.replaceAll('1-0','*')},{...payload,meta:{url:'https://lichess.org/12345678'}}]) {
    const s=service({loadGame:async()=>loaded});assert.equal((await s.get(1,key)).ok,false);assert.equal(s.runs.length,0);
  }
});
test('only a new archive miss extends retries and access errors stop them',async()=>{
  const fail=error=>service({loadGame:async()=>{throw error;}}).get(1,key);
  assert.deepEqual(await fail({code:'ARCHIVE_MISS',publicationPending:true}),{ok:false,key,publicationPending:true});
  assert.deepEqual(await fail({code:'ARCHIVE_MISS'}),{ok:false,key});
  for(const status of [401,403,429]){
    assert.deepEqual(await fail({cause:{status},publicationPending:true}),{ok:false,key,retry:false});
  }
});
test('navigation cancels pending lookup and never starts its stale worker',async () => {
  const gate=deferred(),signals=[];
  const s=service({loadGame:async(id,{signal})=>{signals.push(signal);return gate.promise;}});
  const first=s.get(1,key);await tick();
  const next=s.get(1,'chesscom:99999999');await tick();
  assert.equal(signals[0].aborted,true);
  gate.resolve(payload);
  assert.equal((await first).ok,false);assert.equal((await next).ok,false);assert.equal(s.runs.length,0);
});
test('canceling a running preview stops its signal and cannot populate the cache',async () => {
  const gate=deferred();let signal;
  const s=service({runPreview:async(pgn,s)=>{signal=s;return gate.promise;}});
  const first=s.get(1,key);await tick();s.cancel(1,key);assert.equal(signal.aborted,true);
  gate.resolve(summary);assert.equal((await first).ok,false);
});

test('Firefox preview runner serializes workers, including after a failed game',async () => {
  let active=0,maximum=0;
  const run=createPreviewRunner({},async text=>{active++;maximum=Math.max(maximum,active);await tick();active--;if(text==='bad')throw Error('bad');return text;});
  const values=await Promise.allSettled([run('a'),run('bad'),run('b')]);
  assert.equal(maximum,1);assert.deepEqual(values.map(x=>x.status),['fulfilled','rejected','fulfilled']);
});
test('Chrome runner reuses one offscreen document for a queue and closes it when idle',async () => {
  let created=0,closed=0,active=0,maximum=0;
  const api={runtime:{getURL:p=>'chrome-extension://test/'+p,getContexts:async()=>created ? [{}] : [],
    async sendMessage(message){assert.equal(message.target,'button-preview-host');active++;maximum=Math.max(maximum,active);await tick();active--;return {ok:true,summary};}},
    offscreen:{async createDocument(options){assert.deepEqual(options.reasons,['WORKERS']);created++;},async closeDocument(){closed++;}}};
  const run=createPreviewRunner(api);await Promise.all([run(pgn),run(pgn)]);
  assert.equal(created,1);assert.equal(closed,1);assert.equal(maximum,1);
});
test('a canceled queued Chrome preview cannot create an offscreen worker',async () => {
  const gate=deferred();let analysed=0;
  const api={runtime:{getURL:p=>p,getContexts:async()=>[{}],sendMessage:async message=>{if(message.type==='analyse'){analysed++;return gate.promise;}}},
    offscreen:{createDocument:async()=>{},closeDocument:async()=>{}}};
  const run=createPreviewRunner(api),controller=new AbortController();
  const first=run(pgn),second=run(pgn,controller.signal);controller.abort();
  gate.resolve({ok:true,summary});await first;await assert.rejects(second);assert.equal(analysed,1);
});

test('a completed estimate is remembered locally and reused after the background worker restarts',async () => {
  const store={library:[]},writes=[];
  const api={storage:{local:{get:async()=>({...store}),set:async values=>{writes.push(structuredClone(values));Object.assign(store,values);}}}};
  const first=service({api});
  const result=await first.get(1,key);
  assert.equal(result.ok,true);assert.equal(first.runs.length,1);
  assert.deepEqual(writes,[{[BUTTON_PREVIEW_CACHE_KEY]:[{key,pgn,summary:{...summary,key,players:{w:'Alice',b:'Bob'}}}]}]);
  // A fresh service (new worker lifetime) finds the stored estimate without running the engine.
  const second=service({api});
  const reused=await second.get(2,key);
  assert.equal(second.runs.length,0);assert.equal(reused.ok,true);assert.equal(reused.estimated,true);
  assert.deepEqual(reused.accuracy,summary.accuracy);assert.deepEqual(reused.players,{w:'Alice',b:'Bob'});
  assert.equal(writes.length,1,'reusing a stored estimate writes nothing');
});
test('stored estimates require the exact game, PGN, version and valid scores',() => {
  const entry={key,pgn,summary:{...summary,key}};
  assert.deepEqual(storedPreview([entry],key,pgn),entry.summary);
  assert.equal(storedPreview([entry],'chesscom:99999999',pgn),null);
  assert.equal(storedPreview([entry],key,pgn+' '),null);
  assert.equal(storedPreview([{...entry,summary:{...entry.summary,version:0}}],key,pgn),null);
  assert.equal(storedPreview([{...entry,summary:{...entry.summary,estimated:false}}],key,pgn),null);
  assert.equal(storedPreview([{...entry,summary:{...entry.summary,accuracy:{w:101,b:50}}}],key,pgn),null);
  assert.equal(storedPreview('corrupt',key,pgn),null);assert.equal(storedPreview([null,undefined,{}],key,pgn),null);
});
test('the stored estimate list is bounded and replaces an older entry for the same game',() => {
  const many=Array.from({length:60},(_,i)=>({key:'chesscom:'+(10000+i),pgn,summary}));
  const next=rememberedPreviews(many,{key:'chesscom:10005',pgn:pgn+'x',summary});
  assert.equal(next.length,50);assert.equal(next.at(-1).key,'chesscom:10005');
  assert.equal(next.filter(e=>e.key==='chesscom:10005').length,1);
  assert.deepEqual(rememberedPreviews(undefined,{key,pgn,summary}),[{key,pgn,summary}]);
  assert.deepEqual(rememberedPreviews([{nope:true}],{key,pgn,summary}),[{key,pgn,summary}]);
});
test('a storage failure never fails the preview result',async () => {
  const api={storage:{local:{get:async()=>({library:[]}),set:async()=>{throw Error('quota');}}}};
  const s=service({api});assert.equal((await s.get(1,key)).ok,true);
});
