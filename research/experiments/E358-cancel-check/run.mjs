import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,mkdirSync,mkdtempSync,writeFileSync,appendFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {loadUnpacked} from '../../../scripts/load-unpacked.mjs';
import {revision,digest} from '../../../scripts/bench/engine-offer-delay-plan.mjs';
import {trials,probe,probeSha256,scheduleSha256,verifyEvents} from './protocol.mjs';
import {dir,head,sources} from './source.mjs';

const [ref,...extra]=process.argv.slice(2);
assert.equal(extra.length,0);
assert.equal(availableParallelism(),1,'Pin this process to one logical CPU before launching');
assert.equal(ref,head());
const {hashes,app:files,content_security_policy}=sources(ref);
const parent='research/runs/E358';
mkdirSync(parent,{recursive:true});
const root=mkdtempSync(parent+'/run-').replaceAll('\\','/');
console.log(root);
const profile=mkdtempSync(resolve(root,'profile-')),app=mkdtempSync(resolve(root,'app-'));
const save=(name,value)=>writeFileSync(root+'/'+name+'.json',JSON.stringify(value,null,2)+'\n',{flag:'wx'});
for(const [path,data] of Object.entries(files)) {
  mkdirSync(dirname(app+'/'+path),{recursive:true});
  writeFileSync(app+'/'+path,data,{flag:'wx'});
}
writeFileSync(app+'/manifest.json',JSON.stringify({name:'Optional verification cancellation',
  version:'1.0',manifest_version:3,content_security_policy}));
writeFileSync(app+'/audit.html','<!doctype html><meta charset="utf-8"><title>Synthetic cancellation</title><output></output><script type="module" src="plan.js"></script>');
writeFileSync(app+'/plan.js',[
  "import {runSession} from './"+dir+"/client.js';",
  "fetch('./data/calibration.json').then(r=>r.json()).then(data=>runSession("+JSON.stringify(trials)+",data))",
  ".catch(error=>console.info('cancel-check:'+JSON.stringify({type:'failed',error:String(error?.stack||error)})));"
].join('\n'));
const metadata={ref,revision,hashes,probeSha256,scheduleSha256,
  command:'node '+dir+'/run.mjs '+ref,role:'synthetic browser cancellation only',
  started:new Date().toISOString(),node:process.version,cpu:cpus()[0].model,logicalCPUs:availableParallelism()};
save('plan',metadata);
const lifecycle={attached:[],detached:[],remaining:null};

// Reuse the repository's isolated headless Chrome launch pattern and extension
// loader. A private pipe carries one new tab's events. No server or page eval.
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-background-networking','--disable-sync','--no-default-browser-check',
  '--no-first-run','--enable-unsafe-extension-debugging','--disable-component-update','--lang=en-US',
  '--host-resolver-rules=MAP * ~NOTFOUND','--window-size=1900,1150','--user-data-dir='+profile,
  '--remote-debugging-pipe','about:blank'],
  {windowsHide:true,stdio:['ignore','ignore','pipe','pipe','pipe']});
chrome.stderr.on('data',bytes=>appendFileSync(root+'/chrome.log',bytes));
const pending = new Map(), events = [];
let buffer = '', id=1, sessionId, settled=false, failure=null;
const done = Promise.withResolvers();
done.promise.catch(()=>{});
function fail(error) {
  if (settled) return;
  failure=error;
  settled=true;
  done.reject(error);
  for (const waiter of pending.values()) waiter.reject(error);
  pending.clear();
}
chrome.once('error',fail);
chrome.once('exit',code=>fail(Error('Chrome exited '+code)));
chrome.stdio[3].on('error',fail);
function send(method,params={},session=sessionId) {
  if(failure) throw failure;
  const call = ++id, response = Promise.withResolvers();
  pending.set(call,response);
  const timeout=setTimeout(()=>fail(Error('Timeout '+method)),30000);
  chrome.stdio[3].write(JSON.stringify({id:call,method,params,sessionId:session||undefined})+'\0');
  return response.promise.finally(()=>clearTimeout(timeout));
}
function receive(chunk) {
  try {
    const parts=(buffer+chunk).split('\0');
    buffer=parts.pop();
    for (const part of parts) {
      const packet=JSON.parse(part);
      if (pending.has(packet.id)) {
        const waiter=pending.get(packet.id);
        pending.delete(packet.id);
        if (packet.error) waiter.reject(Error(packet.error.message)); else waiter.resolve(packet.result);
      }
      if (!sessionId || packet.sessionId !== sessionId) continue;
      if(packet.method==='Target.attachedToTarget'&&packet.params.targetInfo.type==='worker')
        lifecycle.attached.push(packet.params.sessionId);
      if(packet.method==='Target.detachedFromTarget'&&lifecycle.attached.includes(packet.params.sessionId))
        lifecycle.detached.push(packet.params.sessionId);
      if (packet.method==='Runtime.exceptionThrown') throw Error(packet.params.exceptionDetails.text);
      if (packet.method!=='Runtime.consoleAPICalled') continue;
      const message=packet.params.args[0]?.value;
      if (typeof message!=='string' || !message.startsWith('cancel-check:')) continue;
      const line=message.slice('cancel-check:'.length);
      appendFileSync(root+'/events.ndjson',line+'\n');
      const event=JSON.parse(line);
      if (event.type==='failed') throw Error(event.error);
      events.push(event);
      if (event.type==='ready') console.log('Engine',event.identity);
      if(event.type==='trial') console.log('Trial',event.index+1,'/',trials.length,event.verdict,event.replacement?.action??'control');
      if(event.type==='done') done.resolve(event.workers);
    }
  } catch(error) { fail(error); }
}

let browser;
const timer=setTimeout(()=>fail(Error('Benchmark time limit exceeded')),3*60*1000);
try {
  const extensionId=await loadUnpacked(chrome,app);
  chrome.stdio[4].on('data',receive);
  browser=(await send('Browser.getVersion')).product;
  assert.equal(browser,probe.browser);
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true});
  await send('Page.bringToFront');
  await send('Page.navigate',{url:'chrome-extension://'+extensionId+'/audit.html'});
  const workers=await done.promise;
  const deadline=Date.now()+5000;
  do {
    const {targetInfos}=await send('Target.getTargets',{},false);
    lifecycle.remaining=targetInfos.filter(t=>t.type==='worker').length;
    if(!lifecycle.remaining&&lifecycle.detached.length===workers) break;
    await new Promise(resolve=>setTimeout(resolve,50));
  } while(Date.now()<deadline);
  save('lifecycle',lifecycle);
  if(failure) throw failure;
  settled=true;
} finally {
  clearTimeout(timer);
  if (chrome.pid && chrome.exitCode===null && chrome.signalCode===null) {
    const exit=once(chrome,'exit');
    chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
    const stop=setTimeout(()=>chrome.kill(),5000);
    try { await exit; } finally { clearTimeout(stop); }
  }
}

const summary=verifyEvents(events,lifecycle);
assert.equal(ref,head());
assert.deepEqual(sources(ref).hashes,hashes);
const rawSha256=digest(readFileSync(root+'/events.ndjson'));
const lifecycleSha256=digest(readFileSync(root+'/lifecycle.json'));
save('result',{...metadata,browser,finished:new Date().toISOString(),rawSha256,lifecycleSha256,...summary});
console.log(root,'verified',browser,summary.rows.length,'trials',summary.startup.length,'workers');
