import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(resolve('scratch','e294-browser-'));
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
      for(const mode of ['moves','peer']){
        await click(mode);
        assert.equal(await js('document.getElementById("'+key+'").getAttribute("aria-pressed")'),'true');
        assert.equal(await js('document.getElementById("'+mode+'").getAttribute("aria-pressed")'),'true');
        const result=await js('({rank:el("rise").textContent,info:el("decision").textContent,n:document.querySelectorAll("#ratings .track").length,bars:document.querySelectorAll("#ordering .track").length})');
        assert.equal(result.n,8);assert.equal(result.bars,8);
        assert.match(result.rank,/^[+-]?\d+\.\d pts$/);
        assert.match(result.info,/Adjusted interval/);
        for(const length of [0,20,40]){
          await js('el("length").value='+length+';el("length").dispatchEvent(new Event("input"))');
          const values=await js('Array.from(document.querySelectorAll("#demo .track span"),x=>x.textContent)');
          assert.deepEqual(values,[(40/(10+length)).toFixed(2),(40/(10+length/4)).toFixed(2)]);
          assert(await js('document.documentElement.scrollWidth<=innerWidth'));
          assert(!await js('/NaN|undefined|Infinity/.test(document.body.innerText)'));
          assert(await js('performance.getEntriesByType("resource").every(x=>x.name.startsWith("file:"))'));
          cases++;
        }
        if(key==='sf19'&&mode==='peer'){
          const shot=await send('Page.captureScreenshot',{format:'png'});
          await writeFile(resolve(dir,width+'.png'),Buffer.from(shot.data,'base64'));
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
