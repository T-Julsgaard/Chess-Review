import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {derive,study} from './report.mjs';
import {readFile} from 'node:fs/promises';
const {html,snapshot,out}=await derive();
assert.equal((await readFile(study+'/report.html','utf8')).replaceAll('\r\n','\n'),html);
const dir=await mkdtemp(resolve(out,'chrome-'));
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new','--disable-background-networking','--disable-sync','--no-default-browser-check',
   '--no-first-run','--disable-extensions','--user-data-dir='+dir,'--remote-debugging-pipe','about:blank'],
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
    const timeout=setTimeout(()=>fail(Error('Timeout '+method)),30000);
    pending.set(call,m=>{clearTimeout(timeout);m.error?fail(Error(m.error.message)):ok(m.result)});
    chrome.stdio[3].write(JSON.stringify({id:call,method,params,sessionId:session})+'\0');
  });
}
async function js(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||'Browser error');
  return r.result.value;
}
try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate',{url:new URL('./report.html',import.meta.url).href});
  for(let i=0;i<80&&!await js('document.querySelectorAll("#bars button").length===12');i++)
    await new Promise(r=>setTimeout(r,100));
  await js('document.fonts.ready.then(()=>true)');
  const click=id=>js('document.getElementById("'+id+'").click()');
  let cases=0,steps=0;
  for(const [width,height] of [[1200,940],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    for(const k of Object.keys(snapshot)){
      await click(k);
      for(const sample of Object.keys(snapshot[k].each)){
        await click(sample);
        for(const mode of ['context','moves']){
          await click(mode);
          const r=snapshot[k].each[sample][mode];
          assert.equal(await js('el("old").textContent'),r.old);
          assert.equal(await js('el("account").textContent'),String(r.account??'Missing'));
          assert.equal(await js('el("diagnostic").hidden'),sample!=='loss');
          assert.equal(await js('el("headline").textContent'),r.decisions<10?'Too short to rate':r.first+' of '+r.n+' matched the engine’s first choice');
          assert.equal(await js('el("method").textContent.includes("Moves only")'),r.active==='moves');
          if(mode==='context'&&['high','sheet'].includes(sample))
            assert(await js('el("method").textContent.includes("'+(sample==='high'?'Too few':'No rating')+'")'));
          if(sample==='loss'){
            for(let i=0;i<12;i++){
              await js('el("bars").children['+i+'].click()');
              assert.equal(await js('el("quality").textContent'),snapshot[k].trace[i].q.toFixed(2)+' / 100');
              assert(await js('el("details").textContent.includes("'+Math.round(snapshot[k].trace[i].raw)+'")'));
              steps++;
            }
            if(k==='sf19lite'&&mode==='context'){
              const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
              await writeFile(resolve(dir,width+'.png'),Buffer.from(shot.data,'base64'));
            }
          }
          assert(await js('document.documentElement.scrollWidth <= innerWidth'));
          assert.equal(await js('performance.getEntriesByType("resource").length'),0);
          cases++;
        }
      }
    }
  }
  assert.equal(steps,144);assert.equal(cases,60);
  assert.deepEqual(errors,[]);
  console.log({dir,cases,steps});
}finally{
  const exit=once(chrome,'exit');
  chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
  const timer=setTimeout(()=>chrome.kill(),5000);
  await exit;
  clearTimeout(timer);
}
