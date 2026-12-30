import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(resolve('scratch','e298-report-'));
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
  const source=JSON.parse(await readFile(new URL('./results.json',import.meta.url)));
  const history=JSON.parse(await readFile(new URL('../E297-longer-history/results.json',import.meta.url)));
  await send('Page.navigate',{url:new URL('./report.html',import.meta.url).href});
  for(let i=0;i<60&&!await js('document.readyState==="complete" && !!document.querySelector("#tails tr")');i++)
    await new Promise(r=>setTimeout(r,100));
  let cases=0;
  for(const [width,height] of [[1200,820],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    for(const key of ['sf19','sf18'])for(const clock of ['timed','plain'])for(const method of ['moves','peer']){
      for(const group of ['general','below','lower','midLow','midHigh','upper','all']){
        const x=source[key][method],s=history[clock].slices[group==='all'?'pooled':group];
        const expected=group==='all'?x.all:x.checks[group];
        const actual=await js(`(()=>{
          el('${key}').click();el('${method}').click();el('${clock}').click();
          el('group').value='${group}';el('group').dispatchEvent(new Event('change'));
          return {
            content:document.body.innerText,fit:document.documentElement.scrollWidth<=innerWidth,
            players:el('sample').textContent,
            values:Array.from(document.querySelectorAll('#history .bar span'),v=>v.textContent),
            pairs:document.querySelector('#stats strong').textContent,
            gain:document.querySelectorAll('#stats strong')[2].textContent
          };
        })()`);
        assert(actual.fit);assert(!/NaN|undefined|Infinity/.test(actual.content));
        assert(actual.players.includes(s.n.toLocaleString('en-US')+' players'));
        assert.equal(actual.values[2],s.six.mae.toFixed(1)+' points');
        assert.equal(Number(actual.pairs),expected.n);
        assert.equal(actual.gain,(expected.gain>0?'+':'')+(100*expected.gain).toFixed(1));
        if(group==='all'&&key==='sf19'&&clock==='timed'&&method==='moves'){
          const shot=await send('Page.captureScreenshot',{format:'png'});
          await writeFile(resolve(dir,width+'.png'),Buffer.from(shot.data,'base64'));
        }
        cases++;
      }
    }
  }
  assert(await js('performance.getEntriesByType("resource").every(x=>x.name.startsWith("file:"))'));
  assert.deepEqual(errors,[]);
  console.log({dir,cases});
}finally{
  const exit=once(chrome,'exit');
  chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
  const timer=setTimeout(()=>chrome.kill(),5000);
  await exit;
  clearTimeout(timer);
}
