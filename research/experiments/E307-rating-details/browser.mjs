import {spawn,execFileSync} from 'node:child_process';
import {mkdir,mkdtemp,writeFile,readFile,appendFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {extensionEntries} from '../../../scripts/package-inputs.mjs';
import {packagePuzzles} from '../../../scripts/package-puzzles.mjs';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {admit,matrix as original,builds} from '../E300-browser-ratings/cases.mjs';
import {fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {stagePreview} from './stage.mjs';
import {exercise} from './exercise.mjs';
import {matrix,check,stats} from './check.mjs';

const study='research/experiments/E307-rating-details';
const prior='research/experiments/E305-rating-preview';
const stage=process.argv[2];
assert(['pilot','test','replay'].includes(stage));
const start=Date.now();
const {sources,receipt,meta}=await admit();
const files=['dialog.mjs','stage.mjs','browser.mjs','plan.md','preview.css','exercise.mjs','check.mjs'];
const binding=await fingerprints([...files.map(f=>study+'/'+f),prior+'/summary.mjs',prior+'/test.json',prior+'/test-results.json']);
await locked(binding,meta.revision);
const reference=await read(prior+'/test.json');
assert.deepEqual(reference.code,meta.code);
assert.equal(reference.input,meta.input);
assert.equal(reference.receipt,hash(json(receipt)));
assert.equal(binding[prior+'/test-results.json'],reference.result);
const before=(await read(prior+'/test-results.json')).rows;
const root='research/runs/E307/'+stage+'-'+start;
const app=resolve(root,'app');
await mkdir(app,{recursive:true});
await writeFile(root+'/receipt.json',json(receipt),{flag:'wx'});
console.log(root);
const archive=resolve(root,'export.tar');
execFileSync('git',['archive','--format=tar','-o',archive,meta.revision,'--',...extensionEntries]);
execFileSync('tar.exe',['-xf',archive,'-C',app]);
const manifest=await read(app+'/manifest.json');
delete manifest.browser_specific_settings;
delete manifest.background.scripts;
await writeFile(app+'/manifest.json',json(manifest));
await packagePuzzles(app);
await writeFile(app+'/local-audit.html','<!doctype html><meta charset="utf-8"><title>Local ratings audit</title><body></body>');
await stagePreview(root,app,study);
const hook=`
globalThis.__details=color=>matchDetails(color);
globalThis.__order=()=>[S.meSide,S.meSide==='w'?'b':'w'];
globalThis.__batch=()=>S.batchGen;
globalThis.__timing=()=>{
  const cost=[];
  let count=0;
  for(let i=0;i<8;i++){
    const start=performance.now();
    for(let j=0;j<100;j++){
      for(const color of ['w','b'])count+=matchDetails(color).summary.length;
    }
    if(i>0)cost.push((performance.now()-start)/100);
  }
  if(!count)throw Error('Missing summaries');
  return cost;
};

globalThis.__switchRating=mode=>setEngineSetting('ratingMode',mode,{warn:false});
globalThis.__trace=()=>{
  const ready=S.total>0&&!S.analyzing&&S.calibrated?.w.complete&&S.calibrated?.b.complete;
  const status={total:S.total,progress:S.progress,mode:S.settings.ratingMode,error:S.analysisError,busy:!!S.analyzing,
    engine:S.bests?.[0]?.calibration?.build,batch:S.batchGen,workers:S.settings.engineWorkers,depth:S.settings.engineDepth};
  if(!ready)return status;
  status.plan=ratingSearchPlan(S.positions,S.players,S.settings.ratingMode,CALIB,status.engine);
  const elements=[...UI.stats.querySelectorAll('.acc-elo,.est-rating')].filter(el=>el.checkVisibility({visibilityProperty:true}));
  status.visible=elements.length;
  status.visibility=document.visibilityState;
  if(elements.length!==2){
    status.panel=UI.stats.className;
    status.page=S.accuracyPage;
    status.count=UI.stats.querySelectorAll('.acc-elo,.est-rating').length;
    status.diagnostics=[];
    for(let el=UI.stats.querySelector('.acc-elo,.est-rating')||UI.stats;el;el=el.parentElement){
      const {display,visibility}=getComputedStyle(el);
      status.diagnostics.push([el.tagName,el.id,el.className,display,visibility,el.offsetWidth,el.offsetHeight]);
    }
  }
  for(const [i,side] of [S.meSide,S.meSide==='w'?'b':'w'].entries()){
    const el=elements[i],s=S.calibrated[side];
    const moves=s.ratingMoves.filter(m=>m.eligible);
    const top=sideMove=>{
      const i=sideMove.ply,p=S.positions[i];
      return S.bests[i-1].bestmove===p.from+p.to+(p.promotion||'');
    };
    status[side]={recorded:Number(S.players[side]?.rating)||null,raw:s.rating,method:s.ratingMethod,
      accuracy:s.accuracy,decisions:s.decisions,primaryTop:s.moves.filter(m=>m.eligible&&top(m)).length,
      eligible:moves.length,top:moves.filter(m=>m.top).length,short:s.shortExcerpt,
      text:el?.textContent??null,tag:el?.dataset.ratingMethod??null,
      described:!!el?.getAttribute('aria-description')};
  }
  return status;
};
`;
await appendFile(app+'/analysis.js',hook);
const record={...meta,binding,stage,role:'synthetic browser audit',command:'node '+study+'/browser.mjs '+stage,
  seed:null,cpu:os.cpus()[0].model,platform:process.platform,node:process.version,receipt:hash(json(receipt)),
  version:manifest.version,export:hash(await readFile(archive)),hook:hash(hook)};
const profile=await mkdtemp(resolve(root,'profile-'));
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new','--disable-background-networking','--disable-sync','--no-default-browser-check',
   '--no-first-run','--enable-unsafe-extension-debugging','--disable-component-update','--lang=en-US',
   '--host-resolver-rules=MAP * ~NOTFOUND','--window-size=1900,1150','--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'],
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

const rows=[];
async function until(expression,check,ms=120000){
  const begin=Date.now();
  let state;
  while(Date.now()-begin<ms){
    state=await js(expression);
    if(check(state))return state;
    if(state?.error)throw Error('Analysis error '+state.error);
    await delay(100);
  }
  throw Error('Timed out waiting for review '+JSON.stringify(state));
}
async function review(item){
  const {pgn,...config}=item;
  const {build,name,mode,depth,plies}=item;
  const id='preview-'+build+'-'+name;
  const handoff={settings:{enginePath:build,ratingMode:mode,engineDepth:depth,engineWorkers:1,
    depthBumped:true,sound:false,coachPlain:true,uiAnim:false},['job:'+id]:{pgn,meta:{gameId:id},source:'pgn'}};
  const key=JSON.stringify('analysis:'+id);
  await send('Page.bringToFront');
  await js('chrome.storage.local.set('+JSON.stringify(handoff)+')');
  assert.equal(await js('chrome.storage.local.get('+key+').then(x=>!!x['+key+'])'),false);
  const trace='document.querySelector("iframe")?.contentWindow?.__trace?.()';
  async function save(label,expected,start){
    const ready=x=>x?.w&&x.mode===expected&&x.total===plies;
    await send('Page.bringToFront');
    await until(trace,ready,300000);
    await send('Page.bringToFront');
    const t=await until(trace,x=>ready(x)&&x.visible===2,5000).catch(async e=>{
      const shot=await send('Page.captureScreenshot',{format:'png'});
      await writeFile(root+'/visibility.png',Buffer.from(shot.data,'base64'));
      throw e;
    });
    const elapsedMs=Date.now()-start;
    assert.equal(t.engine,build);assert.equal(t.depth,depth);assert.equal(t.workers,1);
    const saved=await until('chrome.storage.local.get('+key+').then(x=>{const a=x['+key+'];return a&&[a.engineBuild,a.evals.length,a.evals.every(Boolean),JSON.parse(a.settingsKey)[3]]})',
      x=>x?.[3]===expected,10000);
    assert.deepEqual(saved,[build,plies+1,true,expected]);
    const contents={};
    for(const color of ['w','b']){
      contents[color]=await js('('+exercise.toString()+')(document.querySelector("iframe"),"'+color+'")');
    }
    const cost=await js('document.querySelector("iframe").contentWindow.__timing()');
    const row={...config,name:label,mode:expected,game:hash(pgn),elapsedMs,t,contents,cost};
    check(row,before);
    if(build==='sf19lite'&&label==='loss-context'){
      await js('document.querySelector("iframe").contentDocument.querySelector(".match-count").click()');
      const shot=await send('Page.captureScreenshot',{format:'png'});
      await writeFile(root+'/review.png',Buffer.from(shot.data,'base64'));
    }
    rows.push(row);
    await writeFile(root+'/'+build+'-'+label+'.json',json(row),{flag:'wx'});
    console.log(build,label,elapsedMs);
  }
  const born=Date.now();
  await js('(()=>{const f=document.createElement("iframe");f.style="width:1680px;height:1000px";f.src="analysis.html#'+id+'";document.body.replaceChildren(f)})()');
  await save(name,mode,born);
  if(name==='rated'){
    const reload=Date.now();
    await js('new Promise(ok=>{const f=document.querySelector("iframe");f.addEventListener("load",()=>ok(true),{once:true});f.contentWindow.location.reload()})');
    await save('reload',mode,reload);
    for(const next of ['moves','context']){
      const then=Date.now();
      await js('document.querySelector("iframe").contentWindow.__switchRating("'+next+'")');
      // Delayed reanalysis starts 400ms after the setting change.
      if(next==='moves'&&build==='nnue')await delay(600);
      await save('switch-'+next,next,then);
    }
  }
  await js('document.querySelector("iframe").remove()');
}
try{
  record.browser=(await send('Browser.getVersion')).product;
  const extension=await send('Extensions.loadUnpacked',{path:app});
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.bringToFront');
  await send('Page.navigate',{url:'chrome-extension://'+extension.id+'/local-audit.html'});
  await until('document.title==="Local ratings audit"&&!!document.body&&!!chrome.storage',Boolean,15000);
  for(const build of Object.keys(builds)){
    const cases=matrix(build,sources,original);
    for(const item of stage==='pilot'?cases.filter(x=>['crossHigh','crossMoves'].includes(x.name)):cases)await review(item);
  }
  assert.deepEqual(errors,[]);
  const results={rows,checks:stats(rows,stage)};
  assert(results.checks.withinLimit);
  await writeFile(root+'/results.json',json(results),{flag:'wx'});
  await writeFile(root+'/run.json',json({...record,durationMs:Date.now()-start,result:hash(json(results))}),{flag:'wx'});
  console.log(root,results.checks);
}finally{
  if(chrome.exitCode===null&&chrome.signalCode===null){
    const exit=once(chrome,'exit');
    chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
    const timer=setTimeout(()=>chrome.kill(),5000);
    await exit;
    clearTimeout(timer);
  }
}
