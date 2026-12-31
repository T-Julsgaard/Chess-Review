// Standalone synthetic timing harness. Use one CPU and no existing profile.
// The pinned extension modules are exported byte-for-byte, with no app startup,
// account, open tabs, game inputs, production manifest permissions or network.
import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,mkdirSync,mkdtempSync,writeFileSync,appendFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {loadUnpacked} from '../load-unpacked.mjs';
import {revision,candidates,digest,schedule,select,verifyStartup,verifyPass} from './engine-offer-delay-plan.mjs';

const phase = process.argv[2];
assert.ok(['probe','measure'].includes(phase),'Choose probe or measure');
assert.equal(availableParallelism(),1,'Pin this process to one logical CPU before launching');
const pinned = file => execFileSync('git',['show',revision+':'+file],{windowsHide:true,maxBuffer:4*1024*1024});
const read = file => readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const file = 'scripts/bench/engine-offer-delay';
const probePath = 'docs/benchmarks/2026-12-30-engine-retirement/OFFER-DELAY-PROBE.json';
const locked = phase === 'probe' ? null : read(probePath);
const probe = locked && JSON.parse(locked);
const blocks = schedule(phase,probe);
const hashes = {};
for (const name of ['scripts/load-unpacked.mjs','lib/chess.js']) assert.equal(read(name),pinned(name).toString('utf8'));
for (const suffix of ['.mjs','-client.js','-plan.mjs']) hashes[file+suffix] = digest(read(file+suffix));
mkdirSync('scratch',{recursive:true});
const root = mkdtempSync(resolve('scratch/engine-offer-delay-'));
const profile = mkdtempSync(root+'/profile-'), app = mkdtempSync(root+'/app-');
console.log(root);
const save = (name,value) => writeFileSync(root+'/'+name+'.json',JSON.stringify(value,null,2)+'\n',{flag:'wx'});
for (const path of ['engine/uci.js','engine/progress.js','lib/chess.js','lib/calibrated-search.js',
  'engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm','data/calibration.json','browser-compat.js']) {
  const bytes = pinned(path);
  hashes[path] = digest(bytes);
  mkdirSync(dirname(app+'/'+path),{recursive:true});
  writeFileSync(app+'/'+path,bytes,{flag:'wx'});
}
assert.equal(hashes['engine/stockfish-19-lite-single.js'],'d3344124ab067fb0b90ee77873bb8e9fbf5fc01bc525fe714b0f942581e889e6');
assert.equal(hashes['engine/stockfish-19-lite-single.wasm'],'57ac2d72312aba346760e3f173f687a8c211208e97a87268436f7f0e10bb5387');
if (probe) assert.deepEqual(probe.hashes,hashes);
const {content_security_policy} = JSON.parse(pinned('manifest.json'));
writeFileSync(app+'/manifest.json',JSON.stringify({name:'Local offer timing',version:'1.0',manifest_version:3,content_security_policy}));
writeFileSync(app+'/audit.html','<!doctype html><meta charset="utf-8"><title>Synthetic offer timing</title><script type="module" src="client.js"></script>');
writeFileSync(app+'/client.js',read(file+'-client.js'));
writeFileSync(app+'/plan.js','export const phase = '+JSON.stringify(phase)+', schedule = '+JSON.stringify(blocks)+';');
const inputs = digest(JSON.stringify(candidates));
const metadata = {revision,phase,hashes,inputs,blocks,probeSha256:locked && digest(locked),
  started:new Date().toISOString(),node:process.version,cpu:cpus()[0].model,logicalCPUs:availableParallelism()};
save('plan',metadata);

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
let buffer = '', id=1, sessionId, settled=false;
const done = Promise.withResolvers();
done.promise.catch(()=>{});
function fail(error) {
  if (settled) return;
  settled=true;
  done.reject(error);
  for (const waiter of pending.values()) waiter.reject(error);
  pending.clear();
}
chrome.once('error',fail);
chrome.once('exit',code=>fail(Error('Chrome exited '+code)));
chrome.stdio[3].on('error',fail);
function send(method,params={},session=sessionId) {
  const call = ++id, response = Promise.withResolvers();
  pending.set(call,response);
  const timeout=setTimeout(()=>fail(Error('Timeout '+method)),30000);
  chrome.stdio[3].write(JSON.stringify({id:call,method,params,sessionId:session})+'\0');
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
      if (packet.method==='Runtime.exceptionThrown') throw Error(packet.params.exceptionDetails.text);
      if (packet.method!=='Runtime.consoleAPICalled') continue;
      const message=packet.params.args[0]?.value;
      if (typeof message!=='string' || !message.startsWith('offer-delay:')) continue;
      const line=message.slice('offer-delay:'.length);
      appendFileSync(root+'/events.ndjson',line+'\n');
      const event=JSON.parse(line);
      if (event.type==='failed') throw Error(event.error);
      events.push(event);
      if (event.type==='ready') console.log('Engine',event.identity);
      if (event.type==='block' && ((event.index+1)%10===0 || event.index+1===blocks.length))
        console.log('Blocks',event.index+1,'/',blocks.length);
      if (event.type==='done') { settled=true; done.resolve(); }
    }
  } catch (error) { fail(error); }
}

let browser;
const timer=setTimeout(()=>fail(Error('Benchmark time limit exceeded')),12*60*1000);
try {
  const extensionId=await loadUnpacked(chrome,app);
  chrome.stdio[4].on('data',receive);
  browser=(await send('Browser.getVersion')).product;
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.bringToFront');
  await send('Page.navigate',{url:'chrome-extension://'+extensionId+'/audit.html'});
  await done.promise;
} finally {
  clearTimeout(timer);
  if (chrome.pid && chrome.exitCode===null && chrome.signalCode===null) {
    const exit=once(chrome,'exit');
    chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
    const stop=setTimeout(()=>chrome.kill(),5000);
    try { await exit; } finally { clearTimeout(stop); }
  }
}

assert.equal(events.length,blocks.length+2);
assert.equal(events.at(-1).type,'done');
verifyStartup(events[0],phase);
const {identity,handshakeMs}=events[0];
const observations = blocks.map((block,i)=>{
  const event=events[i+1];
  assert.equal(event.type,'block');
  assert.equal(event.index,i);
  assert.deepEqual(event.passes.map(p=>p.budget),block.order);
  const passes = event.passes.map(pass=>verifyPass(block,pass,phase));
  if (phase==='probe') return {id:block.id,passes};
  return {id:block.id,repeat:block.repeat,kind:block.kind,order:block.order,
    elapsedMs:event.passes.map(p=>p.elapsedMs),passes};
});
const common = {revision,inputs,hashes,browser,identity};
if (phase==='probe') {
  const selected=select(observations);
  save('probe',{...common,roots:observations,selected});
  console.log('Untimed probe selection',selected);
} else {
  assert.equal(browser,probe.browser);
  assert.equal(identity,probe.identity);
  save('timings',{...common,cpu:metadata.cpu,logicalCPUs:metadata.logicalCPUs,node:metadata.node,
    started:metadata.started,finished:new Date().toISOString(),probeSha256:metadata.probeSha256,
    rawSha256:digest(readFileSync(root+'/events.ndjson')),handshakeMs,observations});
}
console.log(browser,phase,'OK');
