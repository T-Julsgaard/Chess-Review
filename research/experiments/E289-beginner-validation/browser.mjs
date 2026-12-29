import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(resolve('scratch','e289-browser-'));
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new','--disable-background-networking','--disable-sync','--no-default-browser-check',
   '--no-first-run','--disable-extensions','--user-data-dir='+dir,'--remote-debugging-pipe','about:blank'],
  {windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
const pending=new Map(),errors=[];
chrome.on('exit',code=>{
  for(const handler of [...pending.values()])handler({error:{message:'Chrome exited with code '+code}});
});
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
    if(chrome.exitCode!==null||chrome.signalCode!==null)return fail(Error('Chrome stopped'));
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
  await send('Page.navigate',{url:new URL('./demo.html',import.meta.url).href});
  for(let i=0;i<60&&!await js('document.readyState==="complete" && !!document.querySelector("#board0 span")');i++)
    await new Promise(r=>setTimeout(r,100));
  await js('document.fonts.ready.then(()=>true)');
  let cases=0;
  for(const [width,height] of [[1320,1030],[900,1080],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    if([1320,390].includes(width)){
      const shot=await send('Page.captureScreenshot',{format:'png'});
      await writeFile(resolve(dir,width+'.png'),Buffer.from(shot.data,'base64'));
    }
    cases+=await js(`(()=>{
      if(packet.block!=='SYNTHETIC-DEMO')throw Error('Use only synthetic games');
      answers.forEach(a=>Object.assign(a,{A:'',B:'',prefer:''}));
      seen.flat().forEach(x=>x.clear());cursors.forEach(x=>x.fill(0));i=0;show();
      const set=(id,v)=>{el(id).value=v;el(id).dispatchEvent(new Event('change'))};
      for(let j=0;j<2;j++){
        if(!el('save').disabled||!el('prefer').disabled)throw Error('premature rating');
        for(const k of [0,1]){
          if(!el('grade'+k).disabled||el('board'+k).children.length!==64)throw Error('board');
          if(el('board'+k).children[56].classList.contains('white')!==(list[j][k].side==='w'))throw Error('orientation');
          for(let step=0;step<8;step++){
            el('forward'+k).click();
            if(el('board'+k).querySelectorAll('.moved').length!==2)throw Error('highlight');
            if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow');
          }
          if(!el('forward'+k).disabled||el('grade'+k).disabled)throw Error('end');
          set('grade'+k,k?'Ordinary':'Unclear');
          el('back'+k).click();
        }
        set('prefer','Tie');
        if(!j)el('next').click();
      }
      el('prev').click();
      if(el('prefer').value!=='Tie'||el('range0').value!=='7')throw Error('lost progress');
      const x=JSON.parse(response());
      if(el('save').disabled||x.answers.length!==2||x.answers.some(a=>a.A!=='Unclear'||a.B!=='Ordinary'||a.prefer!=='Tie'))throw Error('response');
      if(response().includes('frames'))throw Error('export contains games');
      i=0;cursors.forEach(x=>x.fill(0));show();
      return 2;
    })()`);
  }
  assert.equal(cases,8);
  assert.deepEqual(errors,[]);
  console.log({dir,cases});
}finally{
  if(chrome.exitCode===null&&chrome.signalCode===null){
    const exit=once(chrome,'exit');
    chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
    const timer=setTimeout(()=>chrome.kill(),5000);
    await exit;
    clearTimeout(timer);
  }
}
