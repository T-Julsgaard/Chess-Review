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
import {fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {admit,matrix,builds,study as prior} from '../E300-browser-ratings/cases.mjs';
import {analyze} from './analysis.mjs';

const study='research/experiments/E301-short-reviews';
const stage=process.argv[2];
assert(['test','replay'].includes(stage));
const start=Date.now();
const {sources,receipt,meta}=await admit();
const old=await read(prior+'/test.json');
assert.equal(old.receipt,hash(json(receipt)));
assert.equal(old.input,meta.input);
assert.deepEqual(old.code,meta.code);
const binding=await fingerprints([study+'/plan.md',study+'/browser.mjs',study+'/analysis.mjs',
  prior+'/test.json',prior+'/test-results.json']);
await locked(binding,meta.revision);
assert.equal(binding[prior+'/test-results.json'],old.result);
const before=(await read(prior+'/test-results.json')).rows;
const root='research/runs/E301/'+stage+'-'+start;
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
const hook=`
globalThis.__decisions=()=>{
  const {w}=S.calibrated||{};
  if(S.analyzing||!w?.complete||!S.calibrated.b.complete||!S.total)return null;
  const elements=[...UI.stats.querySelectorAll('.acc-elo,.est-rating')].filter(el=>el.checkVisibility({visibilityProperty:true}));
  if(elements.length!==2)return null;
  const label=elements[S.meSide==='w'?0:1];
  const moves=w.moves.filter(m=>m.eligible).map(m=>{
    const i=m.ply,p=S.positions[i];
    const top=S.bests[i-1].bestmove===p.from+p.to+(p.promotion||'');
    const fixed=w.ratingMoves.find(r=>r.ply===i);
    return {ply:i,top,quality:m.quality,fixed:fixed||null};
  });
  return {moves,text:label.textContent,method:label.dataset.ratingMethod,raw:w.rating,
    rated:Number(S.players.w.rating),count:w.decisions,depth:S.settings.engineDepth,
    workers:S.settings.engineWorkers,engine:S.bests[0].calibration.build,accuracy:w.accuracy};
};
`;
await appendFile(app+'/analysis.js',hook);
const record={...meta,stage,role:'synthetic browser audit',command:'node '+study+'/browser.mjs '+stage,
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
  const id='trace-'+build+'-'+name+'-'+depth;
  const handoff={settings:{enginePath:build,ratingMode:mode,engineDepth:depth,engineWorkers:1,
    depthBumped:true,sound:false,coachPlain:true,uiAnim:false},['job:'+id]:{pgn,meta:{gameId:id},source:'pgn'}};
  const key=JSON.stringify('analysis:'+id);
  await send('Page.bringToFront');
  await js('chrome.storage.local.set('+JSON.stringify(handoff)+')');
  assert.equal(await js('chrome.storage.local.get('+key+').then(x=>!!x['+key+'])'),false);
  const clock=Date.now();
  await js('(()=>{const f=document.createElement("iframe");f.style="width:1680px;height:1000px";f.src="analysis.html#'+id+'";document.body.replaceChildren(f)})()');
  await send('Page.bringToFront');
  const t=await until('document.querySelector("iframe")?.contentWindow?.__decisions?.()',x=>x?.moves,180000);
  assert.equal(t.workers,1);assert.equal(t.depth,depth);
  assert.equal(t.engine,build);assert.equal(t.rated,1500);
  assert.equal(t.count,t.moves.length);assert.equal(t.count,plies/2);
  assert.equal(t.method,mode);
  const durationMs=Date.now()-clock;
  const entry={...config,game:hash(pgn),observed:t,computed:analyze(t)};
  if(depth===8){
    for(const setting of ['context','moves']){
      const earlier=before.find(x=>x.build===build&&x.name===item.source+'-'+setting);
      assert.equal(earlier.game,entry.game);
      const target=earlier.t.w;
      const raw=setting==='moves'?entry.computed.moves:entry.computed.context;
      assert.equal(target.text,entry.computed.display[setting]);
      if(target.raw==null)assert.equal(raw,null);
      else assert(Math.abs(raw-target.raw)<1e-7);
      if(mode===setting){assert.equal(t.raw,target.raw);assert.equal(t.text,target.text)}
    }
  }
  rows.push(entry);
  await writeFile(root+'/'+build+'-'+name+'-'+depth+'.json',json(entry),{flag:'wx'});
  console.log(build,name,depth,durationMs);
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
    const cases=matrix(build,sources);
    const loss=cases.find(x=>x.name==='loss-moves');
    await review(loss);
    await review(cases.find(x=>x.name==='mate-context'));
    if(build==='nnue')await review({...cases.find(x=>x.name==='loss-context'),depth:16});
  }
  assert.deepEqual(errors,[]);
  const results={rows};
  await writeFile(root+'/results.json',json(results),{flag:'wx'});
  await writeFile(root+'/run.json',json({...record,binding,durationMs:Date.now()-start,result:hash(json(results))}),{flag:'wx'});
  console.log(root,hash(json(results)));
}finally{
  if(chrome.exitCode===null&&chrome.signalCode===null){
    const exit=once(chrome,'exit');
    chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
    const timer=setTimeout(()=>chrome.kill(),5000);
    await exit;
    clearTimeout(timer);
  }
}
