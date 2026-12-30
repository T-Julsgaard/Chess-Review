import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {prepare,validate} from './kit.mjs';
import {Chess} from '../../../lib/chess.js';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(resolve('scratch','e296-browser-'));
const real=process.argv[2]==='local';
const kit=real?resolve('research/runs/E296/review-kit'):resolve(dir,'review-kit');
if(!real){
  const games=Array.from({length:200},(_,i)=>[0,1,2].map(()=>({
    focal:i,players:[{id:i,color:'w'}],timeControl:'180+0',result:'1-0',moves:['d2d4','d7d5']}))).flat();
  await prepare(Chess,games,dir);
}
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
  async function visit(name,selector){
    await send('Page.navigate',{url:pathToFileURL(resolve(kit,name+'.html')).href});
    for(let i=0;i<80;i++){
      if(await js('document.readyState==="complete" && !!document.querySelector("'+selector+'")'))return;
      await new Promise(r=>setTimeout(r,80));
    }
    throw Error(name+' did not render');
  }
  async function layout(){
    assert(await js('document.documentElement.scrollWidth<=innerWidth'));
    assert(!await js('/NaN|undefined|Infinity/.test(document.body.innerText)'));
    assert(await js('performance.getEntriesByType("resource").every(x=>x.name.startsWith("file:"))'));
  }
  for(const [width,height] of [[1200,820],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    await visit('index','.blocks a');
    assert.equal(await js('document.querySelectorAll(".blocks a").length'),60);
    assert.equal(await js('new Set(Array.from(document.links,x=>x.href)).size'),62);
    await layout();
    const shot=await send('Page.captureScreenshot',{format:'png'});
    await writeFile(resolve(dir,width+'.png'),Buffer.from(shot.data,'base64'));
    const checks=await js(`(async()=>{
      const answer={A:'Ordinary',B:'Unclear',prefer:'Tie'};
      const sample={block:catalog[0].block,answers:Array(10).fill(answer)};
      const data=new DataTransfer();
      for(const row of [sample,sample,{...sample,block:'SYNTHETIC-DEMO'},{}]){
        data.items.add(new File([JSON.stringify(row)],'fixture.json'));
      }
      const input=byId('returns');
      input.files=data.files;
      await input.onchange({target:input});
      return byId('summary').textContent.split('\\n')[0];
    })()`);
    assert.equal(checks,'1 of 60 valid blocks · 59 missing · 3 rejected');
    await visit('practice','#board1 span');
    await layout();
    const packet=await js(`(()=>{
      const choose=(id,value)=>{el(id).value=value;el(id).dispatchEvent(new Event('change'))};
      for(let i=0;i<2;i++){
        if(!el('save').disabled||!el('prefer').disabled||!el('grade0').disabled)throw Error('Early grading');
        for(const k of [0,1]){
          const next=el('forward'+k);
          for(let j=0;j<20&&!next.disabled;j++)next.click();
          if(el('grade'+k).disabled)throw Error('Missing frames');
          choose('grade'+k,'Unclear');
        }
        choose('prefer','Unclear');
        if(!i)el('next').click();
      }
      if(el('save').disabled)throw Error('Saving unavailable');
      return JSON.parse(response());
    })()`);
    assert.equal(packet.block,'SYNTHETIC-DEMO');
    assert.equal(packet.answers.length,2);
    assert(validate(packet,new Set(),new Set()));
    await layout();
  }
  assert.deepEqual(errors,[]);
  console.log({dir,real,widths:[1200,390,320]});
}finally{
  const exit=once(chrome,'exit');
  chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
  const timer=setTimeout(()=>chrome.kill(),5000);
  await exit;
  clearTimeout(timer);
}
