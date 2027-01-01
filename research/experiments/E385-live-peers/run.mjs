import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,mkdirSync,mkdtempSync,writeFileSync,appendFileSync} from 'node:fs';
import {basename,resolve} from 'node:path';
import {loadUnpacked} from '../../../scripts/load-unpacked.mjs';
import {dir,head,sources,baseline,hash,prepare,fingerprint} from './source.mjs';
import {verify} from './oracle.mjs';

const [ref,...extra]=process.argv.slice(2);
assert.equal(extra.length,0);
assert.equal(availableParallelism(),1,'Pin the parent shell to one CPU');
assert.equal(ref,head());
const parent='research/runs/E385';
mkdirSync(parent,{recursive:true});
const root=mkdtempSync(parent+'/run-').replaceAll('\\','/');
console.log(root);
const profile=mkdtempSync(resolve(root,'profile-')),app=mkdtempSync(resolve(root,'app-'));
const save=(name,value)=>writeFileSync(root+'/'+name+'.json',JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const {lock,packageHash}=prepare(root,app,ref);
const metadata={ref,baseline,lock,packageHash,run:root,app:basename(app),started:new Date().toISOString(),
  command:'node '+dir+'/run.mjs '+ref,node:process.version,cpu:cpus()[0].model,logicalCPUs:availableParallelism()};
save('plan',metadata);

// E382's private pipe transport. Only the extension controller emits results.
// No server, site access, existing profile, action injection or page eval.
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-background-networking','--disable-sync','--no-default-browser-check',
  '--no-first-run','--enable-unsafe-extension-debugging','--disable-component-update','--lang=en-US',
  '--host-resolver-rules=MAP * ~NOTFOUND','--window-size=1900,1150','--user-data-dir='+profile,
  '--remote-debugging-pipe','about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe','pipe','pipe']});
chrome.stderr.on('data',bytes=>appendFileSync(root+'/chrome.log',bytes));
const pending=new Map(),events=[],done=Promise.withResolvers();
done.promise.catch(()=>{});
let failure,sessionId,extensionId,browser,remaining,id=1,buffer='',closing=false;
function fail(error){
  if(closing||failure)return;
  failure=error;
  done.reject(error);
  for(const request of pending.values())request.reject(error);
  pending.clear();
}
function send(method,params={},session=sessionId){
  if(failure)throw failure;
  const request=Promise.withResolvers(),call=++id;
  pending.set(call,request);
  chrome.stdio[3].write(JSON.stringify({id:call,method,params,sessionId:session||undefined})+'\0');
  return request.promise;
}
function receive(chunk){
  try{
    const lines=(buffer+chunk).split('\0');
    buffer=lines.pop();
    for(const line of lines){
      const event=JSON.parse(line),request=pending.get(event.id);
      if(request){
        if(event.error)throw Error(event.error.message);
        pending.delete(event.id);
        request.resolve(event.result);
      }
      if(!sessionId||event.sessionId!==sessionId)continue;
      if(event.method==='Runtime.exceptionThrown')throw Error(event.params.exceptionDetails.text);
      if(event.method==='Network.requestWillBeSent'&&!event.params.request.url.startsWith('chrome-extension://'+extensionId+'/'))
        throw Error('Unexpected nonextension request');
      if(event.method!=='Runtime.consoleAPICalled')continue;
      const message=event.params.args[0]?.value;
      if(typeof message!=='string'||!message.startsWith('review-check:'))continue;
      const text=message.slice('review-check:'.length);
      appendFileSync(root+'/events.ndjson',text+'\n');
      const data=JSON.parse(text);
      if(data.type==='failed')throw Error(data.error);
      if(data.type==='trial')console.log('Completed',data.name);
      events.push(data);
      if(data.type==='done')done.resolve();
    }
  }catch(error){fail(error);}
}
chrome.once('error',fail);
chrome.once('exit',code=>fail(Error('Chrome exited '+code)));
chrome.stdio[3].on('error',fail);
process.once('SIGINT',()=>fail(Error('Interrupted, restart in another disposable profile')));
const watchdog=setTimeout(()=>fail(Error('E385 browser deadline')),180000);
try{
  extensionId=await loadUnpacked(chrome,app);
  chrome.stdio[4].on('data',receive);
  browser=(await send('Browser.getVersion')).product;
  assert.match(browser,/^Chrome\/\d+\./);
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*','file://*']});
  await send('Page.navigate',{url:'chrome-extension://'+extensionId+'/audit.html'});
  await done.promise;
  const end=Date.now()+5000;
  do{
    const {targetInfos}=await send('Target.getTargets',{},false);
    remaining=targetInfos.filter(t=>t.type.includes('worker')||t.url.startsWith('chrome-extension://'+extensionId+'/analysis.html')).length;
    if(!remaining)break;
    await new Promise(resolve=>setTimeout(resolve,80));
  }while(Date.now()<end);
  if(failure)throw failure;
}finally{
  closing=true;
  clearTimeout(watchdog);
  if(chrome.pid&&chrome.exitCode===null&&chrome.signalCode===null){
    const exit=once(chrome,'exit');
    chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
    const stop=setTimeout(()=>chrome.kill(),5000);
    try{await exit;}finally{clearTimeout(stop);}
  }
}
const summary=verify(events,remaining);
assert.equal(head(),ref);
const frozen=sources(ref);
assert.deepEqual(frozen.lock,lock);
assert.deepEqual(fingerprint(app,frozen.list,frozen.files),packageHash);
const rawSha256=hash(readFileSync(root+'/events.ndjson'));
save('result',{...metadata,browser,remaining,finished:new Date().toISOString(),rawSha256,...summary});
console.log(root,'verified',browser,summary.views.length,'checked scores');
