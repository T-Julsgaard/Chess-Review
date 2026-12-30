import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(resolve('scratch','e295-browser-'));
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
  for(let i=0;i<60&&!await js('document.readyState==="complete" && !!document.querySelector("#ratings .pair")');i++)
    await new Promise(r=>setTimeout(r,100));
  await js('document.fonts.ready.then(()=>true)');
  const click=id=>js('document.getElementById("'+id+'").click()');
  let cases=0;
  for(const [width,height] of [[1200,820],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    for(const key of ['sf18','sf19']){
      await click(key);
      for(const model of ['history','gradual']){
        await click(model);
        const initial=await js('el("ratings").textContent');
        for(const mode of ['moves','peer']){
          await click(mode);
          for(const kind of ['recovered','earlySustained']){
            await click(kind);
            const info=await js('({ratings:el("ratings").textContent,selected:Array.from(document.querySelectorAll("button[aria-pressed=true]"),b=>b.id),bars:document.querySelectorAll("#ranks .track").length,order:document.querySelectorAll("#ordering .track").length,facts:document.querySelectorAll("#key b").length})');
            assert.equal(info.ratings,initial);
            assert.deepEqual(info.selected,[mode,key,kind,model]);
            assert.equal(info.bars,3);assert.equal(info.order,4);assert.equal(info.facts,6);
            assert(await js('document.documentElement.scrollWidth<=innerWidth'));
            assert(!await js('/NaN|undefined|Infinity/.test(document.body.innerText)'));
            assert(await js('performance.getEntriesByType("resource").every(x=>x.name.startsWith("file:"))'));
            if(key==='sf19'&&mode==='peer'&&model==='gradual'&&kind==='recovered'){
              const shot=await send('Page.captureScreenshot',{format:'png'});
              await writeFile(resolve(dir,width+'.png'),Buffer.from(shot.data,'base64'));
            }
            cases++;
          }
        }
      }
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
