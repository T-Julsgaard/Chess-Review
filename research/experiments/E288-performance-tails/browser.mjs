import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
// Verify the offline chart against the retained aggregates. No game inputs.
const bytes=await readFile(new URL('./results.json',import.meta.url));
const digest=createHash('sha256').update(bytes).digest('hex');
for(const name of ['test','replay']){
  assert.equal(digest,JSON.parse(await readFile(new URL('./'+name+'.json',import.meta.url),'utf8')).result);
}
const {main,bands}=JSON.parse(bytes);
const dir=await mkdtemp(resolve('scratch','e288-browser-'));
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
  await send('Page.navigate',{url:new URL('./report.html',import.meta.url).href});
  for(let i=0;i<60&&!await js('document.readyState==="complete" && !!document.querySelector("#positive .metric")');i++)
    await new Promise(r=>setTimeout(r,100));
  await js('document.fonts.ready.then(()=>true)');
  assert.deepEqual(await js('data'),{main:main.map(({engine,groups,primary,failures,unresolved})=>
    ({engine,groups,primary,failures,unresolved})),bands});
  assert.deepEqual(await js('reverseCounts'),main.map(({slices:{reverse:r}})=>
    [r.n,r.old.reverseSeparated,r.proposed.reverseSeparated]));
  let cases=0;
  for(const [width,height] of [[1320,1090],[900,1150],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    cases+=await js(`(()=>{
      let count=0;
      for(const m of ['2','1','0'])for(const option of [...get('band').options].reverse()){
        const k=option.value,item=data.main[m],a=item.groups[k];
        get('method').value=m;get('method').dispatchEvent(new Event('change'));
        get('band').value=k;get('band').dispatchEvent(new Event('change'));
        if(!get('title').textContent.includes(a.n+' of '+a.total))throw Error('wrong denominator');
        if(!get('headline').textContent.includes(item.primary.proposed+' of '+item.primary.n+' proposed'))throw Error('wrong contrast');
        if(get('warning').hidden!==(a.n>=30))throw Error('warning missing');
        if(a.n){
          const values=[...document.querySelectorAll('.row b')].map(e=>Number(e.textContent.split(' ')[0]));
          const expected=['ordered','winHigh','lossLow','both','winLow','lossHigh','reverseSeparated']
            .flatMap(key=>[a.old[key],a.proposed[key]]);
          if(JSON.stringify(values)!==JSON.stringify(expected))throw Error('bars');
        }
        if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+innerWidth+' '+m+' '+k);
        count++;
      }
      return count;
    })()`);
    if([1320,390].includes(width)){
      const shot=await send('Page.captureScreenshot',{format:'png'});
      await writeFile(resolve(dir,width+'.png'),Buffer.from(shot.data,'base64'));
    }
  }
  assert.equal(cases,72);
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
