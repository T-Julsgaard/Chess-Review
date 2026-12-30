import {spawn} from 'node:child_process';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {headline} from './dialog.mjs';
import {verify,study} from './verify.mjs';
import {readFile} from 'node:fs/promises';
const {html,data,out}=await verify();
assert.equal((await readFile(study+'/review.html','utf8')).replaceAll('\r\n','\n'),html);
const dir=await mkdtemp(resolve(out,'chrome-'));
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
  await send('Page.navigate',{url:new URL('./review.html',import.meta.url).href});
  await send('Page.bringToFront');
  for(let i=0;i<80&&!await js('document.querySelectorAll("#matches button").length===2');i++)
    await new Promise(r=>setTimeout(r,100));
  await js('document.fonts.ready.then(()=>true)');
  const click=id=>js('el("'+id+'").click()');
  const games=await js('Object.entries(cases).map(([k,a])=>[k,a.slice(0,2)])');
  const screenshot=async name=>{
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
    await writeFile(resolve(dir,name+'.png'),Buffer.from(shot.data,'base64'));
  };
  let cases=0,steps=0;
  for(const [width,height] of [[1200,940],[390,844],[320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});
    for(const engine of ['sf19lite','nnue']){
      for(const [game,sets] of games){
        await js('el("example").value="'+game+'";el("example").dispatchEvent(new Event("change"))');
        const pair=sets[engine==='nnue'?1:0];
        assert.equal(await js('el("'+engine+'").disabled'),!pair);
        if(!pair)continue;
        await click(engine);
        const hashes=new Set(sets.flatMap((p,index)=>p?p.filter(Boolean).map(label=>
          data.find(x=>x.build===(index?'nnue':'sf19lite')&&x.name===label).game):[]));
        assert.equal(hashes.size,1);
        for(const [i,name] of pair.entries()){
          const mode=i?'moves':'context';
          assert.equal(await js('el("'+mode+'").disabled'),!name);
          if(!name)continue;
          await click(mode);
          const r=data.find(x=>x.build===engine&&x.name===name);
          assert.equal(r.mode,mode);
          assert.equal(await js('el("'+mode+'").getAttribute("aria-pressed")'),'true');
          assert.equal(await js('el("'+engine+'").getAttribute("aria-pressed")'),'true');
          assert(await js('el("method").textContent.includes('+JSON.stringify(r.contents[r.side].label)+')'));
          assert(await js('document.documentElement.scrollWidth <= innerWidth'));
          const example=engine==='sf19lite'&&game==='line18'&&!i;
          if(example)await screenshot(width+'-overview');
          for(const [j,color] of ['w','b'].entries()){
            const d=r.contents[color],target='el("matches").children['+j+']';
            const h=headline(d);
            assert.equal(await js(target+'.textContent'),h.value+h.method);
            assert.equal(await js('el("published").children['+j+'].textContent'),String(r.published[color]??'—'));
            assert.equal(await js('el("recorded").children['+j+'].textContent'),String(d.account??'Missing'));
            assert((await js(target+'.getAttribute("aria-label")')).startsWith(j?'Black.':'White.'));
            await js(target+'.focus();'+target+'.click()');
            const fields=await js(`(()=>{
              const q=s=>document.querySelector(s),box=q('dialog[open]');
              return [box.scrollWidth<=box.clientWidth+1&&box.getBoundingClientRect().right<=innerWidth+1,
                document.activeElement===q('.match-close'),box.getAttribute('aria-labelledby'),
                ...['account','estimate','method','note','fallback'].map(s=>q('.match-'+s)?.textContent??null)];
            })()`);
            assert.deepEqual(fields,[true,true,'match-title',String(d.account??'Missing'),
              d.estimate===null?null:'≈ '+d.estimate,d.label,d.note,d.fallback?d.fallback+' Using Moves only.':null]);
            if(example&&!j){
              await screenshot(width+'-detail');
              for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
              for(let n=0;n<40&&await js('!!document.querySelector("dialog")');n++)await new Promise(r=>setTimeout(r,20));
            }else{
              await js('new Promise(ok=>{const d=document.querySelector("dialog");d.addEventListener("close",()=>ok(true),{once:true});d.querySelector(".match-close").click()})');
            }
            assert(await js('!document.querySelector("dialog")&&document.activeElement==='+target));
            steps++;
          }
          assert.equal(await js('performance.getEntriesByType("resource").length'),0);
          cases++;
        }
      }
    }
  }
  assert.equal(steps,132);assert.equal(cases,66);
  assert.deepEqual(errors,[]);
  console.log({dir,cases,steps});
}finally{
  const exit=once(chrome,'exit');
  chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
  const timer=setTimeout(()=>chrome.kill(),5000);
  await exit;
  clearTimeout(timer);
}
