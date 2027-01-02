// Offline, test-only Chrome extension copy. No user's profile is opened.
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {extensionEntries} from '../package-inputs.mjs';
import {packagePuzzles} from '../package-puzzles.mjs';
import {hash} from '../../tools/calibration/io.mjs';
import {archive,inputs,pgn,dir,save,read} from './review-priority-inputs.mjs';

const {games}=await inputs();
const root=await mkdtemp(resolve(dir,'chrome-'));
const app=resolve(root,'app');
console.log(root);
archive(app,extensionEntries);
const manifest=JSON.parse(await readFile(app+'/manifest.json','utf8'));
const json=JSON.stringify;
delete manifest.browser_specific_settings;
delete manifest.background.scripts;
await writeFile(app+'/manifest.json',json(manifest));
await packagePuzzles(app);
await writeFile(app+'/local-audit.html','<!doctype html><meta charset="utf-8"><title>Review scheduling</title><body></body>');

const client=await readFile(new URL('review-priority-client.js',import.meta.url),'utf8');
let source=await readFile(app+'/analysis.js','utf8');
function replace(needle,insert) {
  assert.equal(source.split(needle).length,2,needle);
  source=source.replace(needle,()=>insert);
}
const priority="window.parent.__case?.mode==='priority'";
replace('const targeted = panelCount === 1', 'const targeted = '+priority+' || panelCount === 1');
replace('const res = await eng.analyse(fen, reviewDepth(), want, searchHistory(S.positions, i));',
  'const res = await eng.analyse(fen, reviewDepth(), want, searchHistory(S.positions, i), null, {cold:'+priority+'});');
replace('(async function main() {','{\n'+client+'\n}\n(async function main() {');
const sourceHash=hash(source);
if(process.argv.includes('--cpu'))source+='\nwindow.__jump=i=>go(i,{animate:false});';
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
  const browser=(await send('Browser.getVersion')).product;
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
  const profiles=[
    {name:'desktop',workers:4,pace:1,rate:1},
    {name:'mid',workers:2,pace:2,rate:2},
    {name:'low',workers:1,pace:4,rate:4}
  ];
  // CPU time is the change in process counters for this isolated browser.
  // Read before each game, at first completion and after navigation.
  const cpuRun=process.argv.includes('--cpu');
  async function cpu() {
    const {processInfo}=await send('SystemInfo.getProcessInfo',{},false);
    return Object.fromEntries(processInfo.map(p=>[p.id,p.cpuTime]));
  }
  const used=(a,b)=>Object.entries(b).reduce((sum,[id,t])=>sum+Math.max(0,t-(a[id]||0)),0);
  const pilot=process.argv.includes('--pilot');
  const cases=[];
  for(const [k,settings] of profiles.entries()) {
    for(const label of ['tactic','public']){
      const order=['full','priority','deferred'];
      for(let j=0;j<3;j++)cases.push({...settings,label,mode:order[(k+j)%3]});
    }
  }
  for(const k of [0,2])cases.push({...profiles[k],label:'long',mode:'priority'});
  for(const spec of cases){
    if(cpuRun && (spec.label!=='public' || spec.name==='mid'))continue;
    if(pilot && spec.label!=='tactic')continue;
    const {name,mode,label,workers,rate}=spec;
    const key=[name,label,mode].join('-'),path=dir+'/'+(cpuRun?'cpu-':'')+key+'.json';
    if(existsSync(path)){
      const previous=read(path);
      assert.equal(previous.sourceHash,sourceHash);
      assert.deepEqual(previous.spec,spec);
      continue;
    }
    const moves=label==='tactic'?'1. e4 e5 2. Nf3 Qh4 3. Nxh4 *':pgn(games[label==='long'?30:0]);
    const settings={enginePath:'sf19lite',classifyLines:2,engineLines:2,analysisPanelLinesVersion:1,
      ratingMode:'context',engineDepth:16,engineWorkers:workers,depthBumped:true,engineSkill:20,
      accuracyDesign:'phases-modern',modernAccuracyVersion:2,uiSetup:'custom',sound:false,coachPlain:true,uiAnim:false};
    const values={'introTour:seen':true,'introTour:explanationsPending':false,settingsResetFor040:true,
      tabStylesResetFor050:true,stockfish19LinesV1:true,settings,
      ['job:'+key]:{pgn:moves,meta:{gameId:key},source:'pgn'}};
    await send('Emulation.setCPUThrottlingRate',{rate});
    await js('chrome.storage.local.clear()');
    await js('chrome.storage.local.set('+json(values)+')');
    const before=cpuRun ? await cpu() : null;
    await js('globalThis.__case='+json(spec)+';globalThis.f=document.createElement("iframe");'+
      'f.style="width:1680px;height:1000px;border:none";f.src="analysis.html#'+key+'";document.body.replaceChildren(f);true');
    await send('Page.bringToFront');
    await delay(240);
    await send('Page.bringToFront');
    const api='f.contentWindow.__priority';
    await until(api+'?.status()',x=>x?.ready,420000);
    const ready=cpuRun ? await cpu() : null;
    const result=await js(api+'.finish()');
    assert.equal(result.first.engine,'sf19lite');
    assert.equal(result.pool,workers);
    assert(result.visible && result.startVisible);
    if(label==='tactic' && mode!=='deferred') assert.deepEqual(result.first.great,[5]);
    const targets=label==='tactic'?[4,1,2,1]:label==='public'?[1,7,17,11,7]:[1,54,104,151,54];
    // Start the first four visits before their predecessors can finish.
    // Wait for the last requested position and then revisit it from cache.
    let burst;
    if(cpuRun) {
      burst=await js(`(async()=>{
        const w=f.contentWindow, api=w.__priority;
        const t=performance.now(),steps=[];
        for(const i of [1,7,17,11]){
          const start=performance.now();
          w.__jump(i);
          steps.push(performance.now()-start);
          await new Promise(resolve=>setTimeout(resolve,75));
        }
        await api.visit(11);
        return {steps,ms:performance.now()-t};
      })()`);
      await js(api+'.visit(11)');
    } else for(const index of targets)await js(api+'.visit('+index+')');
    await delay(350);
    const final=await js(api+'.finish()');
    assert.deepEqual(errors,[]);
    const cpuSeconds=cpuRun ? {ready:used(before,ready),after:used(before,await cpu())} : undefined;
    save(path,{browser,spec,sourceHash,...final,cpuSeconds,burst});
    console.log(key,Math.round(final.ready),'ms, Great',final.first.great.length,'cached',final.first.cached,
      'nav',final.nav.map(n=>Math.round(n.panel)).join(','));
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
