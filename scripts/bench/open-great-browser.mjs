// Offline, test-only Chrome extension copy. No user's profile is opened.
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {extensionEntries} from '../package-inputs.mjs';
import {packagePuzzles} from '../package-puzzles.mjs';
import {inputs,pgn,dir,read} from './review-priority-inputs.mjs';

const screen = !process.argv.includes('--unscreened');
const {games}=await inputs();
const root=await mkdtemp(resolve(dir,'chrome-'));
const app=resolve(root,'app');
console.log(root);
const {execFileSync}=await import('node:child_process');
const {mkdirSync}=await import('node:fs');
mkdirSync(app);
execFileSync('git',['archive','-o',root+'/base.tar','3a04f1af2dc42c343bd79782918d327750507cd9','--',...extensionEntries]);
execFileSync('tar',['-xf',root+'/base.tar','-C',app]);
const manifest=JSON.parse(await readFile(app+'/manifest.json','utf8'));
const json=JSON.stringify;
delete manifest.browser_specific_settings;
delete manifest.background.scripts;
await writeFile(app+'/manifest.json',json(manifest));
await packagePuzzles(app);
await writeFile(app+'/local-audit.html','<!doctype html><meta charset="utf-8"><title>Review scheduling</title><body></body>');

const client=`// Injected only into a disposable extension copy, before main() starts.
const bench = window.parent.__case;
const started = performance.now(), clock = () => performance.now() - started;
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
const paint = () => new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const searches = [], nav = [];
const probe = {nav, searches, startVisible:!document.hidden};
window.__priority = probe;

const originalSearch = Engine.prototype.analyse;
Engine.prototype.analyse = async function(...args) {
  const t = clock(), busy=S.analyzing;
  if (busy) probe.pool = S.evalEngines.length;
  const r = await originalSearch.apply(this,args);
  const raw = clock()-t;
  // CDP throttling of the renderer is not a reliable WASM speed limit.
  // Explicitly pace completed requests without changing any Stockfish inputs.
  if (bench.pace>1) await pause((bench.pace-1)*raw);
  searches.push({i:args[3]?.moves.length,lines:args[2],busy,raw,ms:clock()-t});
  return r;
};
probe.show=()=>setAccuracyPage(1);
probe.state=()=>({ready:probe.ready,checking:S.greatChecks,first:probe.first?.great,great:initialState().great,
  visible:!!UI.stats.querySelector('[data-great-side][aria-busy]'),count:initialState().cached,done:panelWarmJob?.finished,
  advanced:initialState().critical.map(Boolean),panel:!!cachedPanelLines(),time:clock()});
function initialState() {
  const pick = label => S.classif.flatMap((c,i)=>c===label?[i]:[]);
  return {great:pick('great'),classes:S.classif.slice(1),grades:S.moveGrades.slice(1),
    acc:{...S.acc},scores:S.bests.map(b=>[b.bestmove,b.score,b.playedScore]),
    critical:['w','b'].map(c=>S.gameStats?.[c]?.critical??null),
    cached:S.bests.filter(b=>b.annotationSearch).length,idx:S.idx,
    lines:cachedPanelLines()?.lines?.length||0,offers:S.offerChecks.slice(),engine:S.activeEngineBuild};
}
const originalSave=saveToLibrary;
saveToLibrary = (...args) => {
  if (!S.analyzing && !S.analysisError && S.total && !probe.first) {
    probe.ready=clock();
    probe.first=initialState();
    probe.visible=!document.hidden;
  }
  return originalSave(...args);
};
probe.status=()=>({ready:probe.ready,error:S.analysisError,progress:S.completed});
probe.visit=async i=>{
  const t=clock();
  go(i,{animate:false});
  const sync=clock()-t;
  const cached=!!cachedPanelLines();
  const drawn=paint().then(()=>clock()-t);
  const expire=t+90000;
  while (!cachedPanelLines() && clock()<expire) await pause(12);
  const entry=cachedPanelLines();
  if (!entry || S.idx!==i) throw Error('Panel did not follow navigation');
  const panel=clock()-t;
  nav.push({i,cached,sync,drawn:await drawn,panel,lines:entry.lines});
};
probe.finish=()=>({
  ...probe, elapsed:clock(), later:initialState(), jobDone:panelWarmJob?.finished,
  starts:S.positions.length
});
`;
let source=(await readFile(app+'/analysis.js','utf8')).replaceAll('\r\n','\n').replace('(async function main() {',()=>'{\n'+client+'\n}\n(async function main() {');
// Use a uniform final gap. Keep the existing gates only for scheduling.
const oldGap = 'criticalReply(state.positions[i - 1], move.color, root, annotationOutcome(i, state), CALIB?.clsWp?.inacc)';
assert(source.includes(oldGap));
source=source.replace(oldGap,oldGap.replace('CALIB?.clsWp?.inacc','15'));
source=source.replace("function onlyGoodReply(i, state) {",`
const excluded = new Set(), widerGates = new Set();
function broaden(i, state) {
  if (state !== S || S.analyzing || excluded.has(i-1)) return false;
  widerGates.add(i-1);
  const root=annotationRoot(i-1,S), p=S.positions[i];
  if(root===S.bests[i-1]) { S.greatChecks.push(i-1); return false; }
  if(root?.score?.mate!=null)return false;
  const reply=criticalReply(S.positions[i-1],p.color,root,SF19_OUTCOME,15);
  return reply?.critical && reply.move===p.from+p.to+(p.promotion||'');
}
`+"function onlyGoodReply(i, state) {")
.replace('&& onlyGoodReply(i, state)) return "great";','&& onlyGoodReply(i, state)) return "great";\n  if(notMateRel && std[i]==="excellent" && !(!previousMiss && wasNotMateRel(0) && (previousMistake || pStd(0)==="blunder")) && broaden(i,state))return "great";')
.replace("for (const i of [...S.greatChecks])","for (const i of [...S.greatChecks].sort((a,b)=>Number(widerGates.has(a))-Number(widerGates.has(b))))")
.replace("      job.idx = i;\n      job.interrupted = false;",(screen ? `
      if(widerGates.has(i) && !fill) {
        const passes=new Map(), p=positions[i+1];
        const played=p.from+p.to+(p.promotion||'');
        await job.engine.analyse(positions[i].fen,10,2,searchHistory(positions,i),snap=>{
          const reply=criticalReply(positions[i],p.color,snap,SF19_OUTCOME,5);
          if(reply) passes.set(snap.lines[0].depth,reply.critical && reply.move===played);
        },{cold:true});
        if(passes.get(8)===false && passes.get(10)===false) {
          excluded.add(i);
          refreshAnnotations(i);
          return;
        }
      }
` : '')+"      job.idx = i;\n      job.interrupted = false;");
await writeFile(app+'/engine/uci.js',(await readFile(app+'/engine/uci.js','utf8')).replace('if (snapshot && (job.progressAt == null || now - job.progressAt >= 120))','if (snapshot)'));
assert.equal(source.includes('if(widerGates.has(i)'),screen);
await writeFile(app+'/analysis.js',source);
const profile=await mkdtemp(resolve(root,'profile-'));
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new','--disable-background-networking','--disable-sync','--no-default-browser-check',
   '--no-first-run','--enable-unsafe-extension-debugging','--disable-component-update','--lang=en-US',
   '--host-resolver-rules=MAP * ~NOTFOUND','--window-size=1900,1150','--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'],
  {windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
const pending=new Map(),errors=[];
let buf='',id=0,sessionId;
chrome.stdio[4].setEncoding('utf8');
chrome.stdio[4].on('data',data=>{
  const parts=(buf+data).split('\0');buf=parts.pop();
  for(const part of parts){
    const packet=JSON.parse(part);
    if(packet.method==='Runtime.exceptionThrown')errors.push(packet.params.exceptionDetails.text);
    const handler=pending.get(packet.id);
    if(handler){pending.delete(packet.id);handler(packet)}
  }
});
function send(method,params={},session=sessionId){
  return new Promise((ok,fail)=>{
    const call=++id;
    const timeout=setTimeout(()=>fail(Error('Timeout '+method)),100000);
    pending.set(call,m=>{clearTimeout(timeout);m.error?fail(Error(m.error.message)):ok(m.result)});
    chrome.stdio[3].write(JSON.stringify({id:call,method,params,sessionId:session||undefined})+'\0');
  });
}
async function js(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||'Browser error');
  return r.result.value;
}


async function until(expression,check,ms=120000){
  const begin=Date.now();
  let state;
  while(Date.now()-begin<ms){
    state=await js(expression);
    if(check(state))return state;
    if(state?.error)throw Error('Analysis error '+state.error);
    await delay(100);
  }
  throw Error('Timed out waiting for review '+JSON.stringify(state));
}
try{
  console.log((await send('Browser.getVersion')).product);
  const extension=await send('Extensions.loadUnpacked',{path:app});
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.bringToFront');
  await send('Page.navigate',{url:'chrome-extension://'+extension.id+'/local-audit.html'});
  await until('document.title==="Review scheduling"&&!!document.body&&!!chrome.storage',Boolean,15000);

  await delay(1200); // Let the extension's initial install handoff settle.
  await send('Page.bringToFront');
  await until('!document.hidden',Boolean,5000);
  for (const spec of [{name:'desktop',label:'public',workers:4,rate:1,pace:1},{name:'low',label:'public',workers:1,rate:4,pace:4}]) {
    const {name,label,workers,rate}=spec;
    const key='live-'+name, moves=pgn(games[0]);
    const settings={enginePath:'sf19lite',classifyLines:2,engineLines:2,analysisPanelLinesVersion:1,
      ratingMode:'context',engineDepth:16,engineWorkers:workers,depthBumped:true,engineSkill:20,
      accuracyDesign:'phases-modern',modernAccuracyVersion:2,uiSetup:'custom',sound:false,coachPlain:true,uiAnim:false};
    const values={'introTour:seen':true,'introTour:explanationsPending':false,settingsResetFor040:true,
      tabStylesResetFor050:true,stockfish19LinesV1:true,settings,
      ['job:'+key]:{pgn:moves,meta:{gameId:key},source:'pgn'}};
    await send('Emulation.setCPUThrottlingRate',{rate});
    await js('chrome.storage.local.clear()');
    await js('chrome.storage.local.set('+json(values)+')');
    await js('globalThis.__case='+json(spec)+';globalThis.f=document.createElement("iframe");'+
      'f.style="width:1680px;height:1000px;border:none";f.src="analysis.html#'+key+'";document.body.replaceChildren(f);true');
    await send('Page.bringToFront');
    await delay(240);
    await send('Page.bringToFront');
    const api='f.contentWindow.__priority';
    await until(api+'?.status()',x=>x?.ready,420000);
    await js(api+'.show()');
    console.log(name,await js(api+'.state()'));
    const state=await until(api+'.state()',x=>x.done&&x.panel);
    console.log(name,state);
    const full=read(dir+'/'+name+'-'+label+'-full.json');
    const latest=await js(api+'.finish()');
    assert.equal(latest.later.great.length,4);
    assert(latest.startVisible && latest.visible);
    assert.equal(latest.pool,workers);
    console.log('counts',latest.searches.length);
    assert.deepEqual(latest.later.scores,full.first.scores);
    assert.deepEqual(latest.later.acc,full.first.acc);
    assert.deepEqual(errors,[]);
    assert.equal(state.count,screen ? 8 : 13);
    assert.deepEqual(state.great,[12,16,17,25]);
    await js(api+'.visit(1)');
    const test=await js(api+'.finish()');
    assert.deepEqual(test.nav[0].lines,full.nav[0].lines);
    console.log('new lines',test.nav[0].panel);
    assert.deepEqual(errors,[]);
    await js('f.remove()');
    await delay(120);
  }
}finally{
  if(chrome.exitCode===null&&chrome.signalCode===null){
    const exit=once(chrome,'exit');
    chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
    const timer=setTimeout(()=>chrome.kill(),5000);
    await exit;
    clearTimeout(timer);
  }
}
