import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(resolve('scratch','e283-browser-'));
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
  await send('Page.navigate',{url:new URL('./preview.html',import.meta.url).href});
  for(let i=0;i<60&&!await js('document.readyState==="complete" && !!document.querySelector("#strip button")');i++)
    await new Promise(r=>setTimeout(r,100));
  await js('document.fonts.ready.then(()=>true)');
  const click=id=>js('document.getElementById("'+id+'").click()');
  let cases=0;
  for(const [width,height] of [[1350,900],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    for(const name of ['strong','top','bot','gap','short','elite','tough']){
      await js('document.getElementById("example").value="'+name+'";select()');
      for(const mode of ['context','moves']){
        await click(mode);
        assert(await js('document.documentElement.scrollWidth <= innerWidth && document.getElementById("board").children.length===64'));
        assert(await js('document.querySelector("#strip button").getBoundingClientRect().width>=24'));
        const title=await js('document.querySelector("h1").textContent');
        const blocked=['top','bot','short'].includes(name)||name==='elite'&&mode==='context';
        assert.equal(title.includes('matched'),blocked);
        if(mode==='moves'&&!blocked)assert(title.startsWith('≈'));
        if(name==='gap'&&mode==='moves')assert(await js('document.getElementById("subtitle").textContent.includes("Incomplete clocks")'));
        assert.equal(await js('document.getElementById("meter").hidden'),mode==='moves'||blocked);
        if((name==='strong'&&mode==='context')||(name==='top'&&width===390&&mode==='moves')){
          await js('Promise.all(Array.from(document.images,img=>img.decode())).then(()=>true)');
          const shot=await send('Page.captureScreenshot',{format:'png'});
          await writeFile(resolve(dir,width+'-'+name+'.png'),Buffer.from(shot.data,'base64'));
        }
        await click('first');assert(await js('document.getElementById("back").disabled'));
        await click('last');assert(await js('document.getElementById("next").disabled'));
        await js('document.querySelector("#strip button").click()');
        assert(await js('document.getElementById("move").textContent==="1. e4"'));
        await click('next');assert(await js('document.getElementById("move").textContent==="2. Nf3"'));
        cases++;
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
