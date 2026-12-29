import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(resolve('scratch','e286-browser-'));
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
  await send('Page.navigate',{url:new URL('./comparison.html',import.meta.url).href});
  for(let i=0;i<60&&!await js('document.readyState==="complete" && !!document.querySelector("#other")');i++)
    await new Promise(r=>setTimeout(r,100));
  await js('document.fonts.ready.then(()=>true)');
  const click=id=>js('document.getElementById("'+id+'").click()');
  let cases=0;
  for(const [width,height] of [[1280,920],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    for(const n of [19,18]){
      await click('play'+n);
      assert(await js('document.documentElement.scrollWidth <= innerWidth'));
      assert.equal(await js('document.querySelector("#self").textContent'),'3100');
      assert.equal(await js('document.querySelector("#other").textContent'),n===19?'2500':'2550');
      assert.equal(await js('document.querySelector("[aria-pressed=true]").id'),'play'+n);
      assert.deepEqual(await js('Array.from(document.querySelectorAll(".track"),t=>t.querySelectorAll(".yes").length)'),
        n===19?[1,13,15]:[0,9,12]);
      await js('document.querySelector("details").open=true');
      assert(await js('document.documentElement.scrollWidth <= innerWidth'));
      await js('document.querySelector("details").open=false');
      if(width===1280&&n===18){
        const shot=await send('Page.captureScreenshot',{format:'png'});
        await writeFile(resolve(dir,'comparison.png'),Buffer.from(shot.data,'base64'));
      }
      cases++;
    }
  }
  assert.deepEqual(errors,[]);
  console.log({dir,cases});
}finally{
  const exit=once(chrome,'exit');
  chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
  const timer=setTimeout(()=>chrome.kill(),5000);
  await exit;
  clearTimeout(timer);
}
