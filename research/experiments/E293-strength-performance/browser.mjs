import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(resolve('scratch','e293-browser-'));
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
  for(let i=0;i<60&&!await js('document.readyState==="complete" && !!document.querySelector("#games button")');i++)
    await new Promise(r=>setTimeout(r,100));
  await js('document.fonts.ready.then(()=>true)');
  const click=id=>js('document.getElementById("'+id+'").click()');
  let cases=0;
  for(const [width,height] of [[1200,820],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    for(const key of ['sf18','sf19']){
      await click(key);
      assert.deepEqual(await js('Array.from(document.querySelectorAll(".measure b"),x=>Number(x.textContent))'),
        key==='sf19'?[272,252,236,235]:[268,248,234,233]);
      assert(await js('document.documentElement.scrollWidth <= innerWidth'));
      cases++;
    }
    for(const mode of ['peer','moves']){
      await click(mode);
      for(const [scenario,index] of [['three',0],['three',1],['three',2],['all',0],['short',0]]){
        await js('document.getElementById("example").value="'+scenario+'";render()');
        if(scenario==='three')await click('g'+index);
        const info=await js('({rank:byId("quality").textContent,score:byId("rating").textContent,hidden:byId("meter").hidden,overflow:document.documentElement.scrollWidth>innerWidth,pressed:byId("'+mode+'").getAttribute("aria-pressed")})');
        assert.equal(info.overflow,false);
        assert.equal(info.pressed,'true');
        assert.equal(info.hidden,scenario!=='three');
        assert.equal(info.score,mode==='peer'?'1,280':scenario==='three'?'≈ 1,300':'Unavailable');
        if(scenario==='three'){
          assert.equal(parseInt(info.rank),(mode==='peer'?[92,54,9]:[77,39,5])[index]);
          assert.equal(await js('byId("history").hidden'),mode==='peer');
          if(mode==='moves'){
            await click('one');
            assert.equal(await js('byId("rating").textContent'),['≈ 1,550','≈ 1,250','≈ 1,100'][index]);
            assert.equal(await js('byId("quality").textContent'),info.rank);
            assert(await js('document.documentElement.scrollWidth<=innerWidth'));
            await click('allThree');
            assert.equal(await js('byId("rating").textContent'),info.score);
            cases++;
          }
        }else assert.equal(info.rank,scenario==='all'?'32 of 32':'6 of 10');
        assert(await js('performance.getEntriesByType("resource").every(x=>x.name.startsWith("file:"))'));
        if((width===1200&&scenario==='three'&&!index&&mode==='peer')||(width===390&&scenario==='all'&&mode==='moves')){
          const shot=await send('Page.captureScreenshot',{format:'png'});
          await writeFile(resolve(dir,width+'.png'),Buffer.from(shot.data,'base64'));
        }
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
