import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(resolve('scratch','e287-browser-'));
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
  for(let i=0;i<60&&!await js('document.readyState==="complete" && !!document.querySelector("#moves button")');i++)
    await new Promise(r=>setTimeout(r,100));
  await js('document.fonts.ready.then(()=>true)');
  const click=id=>js('document.getElementById("'+id+'").click()');
  let cases=0;
  for(const [width,height] of [[1320,940],[900,950],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    for(const n of [19,18]){
      await click('s'+n);
      const checked=await js(`(()=>{
        const e=byId('example');
        for(let i=0;i<examples.length;i++){
          e.value=String(i);e.dispatchEvent(new Event('change'));
          const r=examples[i][reviewer],buttons=byId('moves').children;
          if(buttons.length!==r.details.length||cursor!==Math.max(0,r.worst))throw Error('wrong decision');
          if(byId('board').querySelectorAll('.square').length!==64)throw Error('board');
          if(Number(byId('rating').textContent)!==r.display)throw Error('rating');
          if(r.counts.first!==r.details.filter(x=>x[2]==='first').length)throw Error('count');
          byId('ratingBox').open=true;
          if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+innerWidth+' '+i);
          byId('ratingBox').open=false;
          buttons[0].click();if(!byId('back').disabled)throw Error('back');
          byId('next').click();if(cursor!==1)throw Error('next');
          byId('flip').click();if(!flipped)throw Error('flip');
          buttons[buttons.length-1].click();if(!byId('next').disabled)throw Error('end');
          if(r.worst>=0){byId('jump').click();if(cursor!==r.worst)throw Error('jump')}
          const at=cursor;
          byId('s'+(37-reviewer)).click();
          if(cursor!==at||!flipped)throw Error('lost position');
          byId('s'+(37-reviewer)).click();
        }
        e.value='0';e.dispatchEvent(new Event('change'));
        return examples.length;
      })()`);
      cases+=checked;
      if(n===18&&[1320,390].includes(width)){
        await js('Promise.all(Array.from(document.images,img=>img.decode())).then(()=>true)');
        const shot=await send('Page.captureScreenshot',{format:'png'});
        await writeFile(resolve(dir,width+'.png'),Buffer.from(shot.data,'base64'));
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
