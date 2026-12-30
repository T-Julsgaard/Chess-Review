import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,readFile,appendFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {Chess} from '../../lib/chess.js';
import {permission} from '../../research/experiments/E284-high-ratings/source.mjs';
import {engineConfig} from '../../tools/calibration/engine.mjs';
import {hash,hashFile,json as readJson} from '../../tools/calibration/io.mjs';
import assert from 'node:assert/strict';
import {extensionEntries,privatePackagePath} from '../package-inputs.mjs';
import {packagePuzzles} from '../package-puzzles.mjs';
import {cp} from 'node:fs/promises';
const smoke=process.argv.includes('--pilot');
const baseline=process.argv[2];
if(!smoke)assert(/^scratch\/engine-check-\d+$/.test(baseline),'Pass scratch/engine-check-<run> from the CLI benchmark');
const root=await mkdtemp(resolve('scratch/engine-browser-'));
console.log(root);
const app=resolve(root,'app');
for(const name of extensionEntries)await cp(name,app+'/'+name,{recursive:true,filter:f=>!privatePackagePath(f)});
const {data}=await permission('inspect',false);
const panel=await data.readJson('tools/calibration/public/dataset.json.gz');
const games=['oneIHkm8','aQ903hcx','nhuWmN0z'].map(id=>panel.find(g=>g.id===id&&g.split==='train'));
const engines=await Promise.all(['stockfish-nnue','stockfish-19-lite-single'].map(name=>engineConfig(app+'/engine/'+name+'.js')));
await writeFile(root+'/input.json',JSON.stringify({engines,receipt:data.receipt,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()}));
if(!smoke){
  const source=await readJson(baseline+'/manifest.json');
  assert.equal(source.pilot,false);
  assert.deepEqual(source.games.map(g=>g.moves),games.map(g=>hash(JSON.stringify(g.moves))));
  for(const [name,digest] of Object.entries(source.hashes)){
    if(/^(analysis\.js|lib\/|engine\/|data\/)/.test(name))assert.equal(await hashFile(app+'/'+name),digest,name);
  }
}
const manifest=JSON.parse(await readFile(app+'/manifest.json','utf8'));
const json=JSON.stringify;
delete manifest.browser_specific_settings;
delete manifest.background.scripts;
await writeFile(app+'/manifest.json',json(manifest));
await packagePuzzles(app);
await writeFile(app+'/local-audit.html','<!doctype html><meta charset="utf-8"><title>Local ratings audit</title><body></body>');

await appendFile(app+'/analysis.js','\nglobalThis.__S=S;');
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
const workers=smoke?2:4;
async function until(expression,check,ms=300000){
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
try{
  const browser=(await send('Browser.getVersion')).product;
  const extension=await send('Extensions.loadUnpacked',{path:app});
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.bringToFront');
  await send('Page.navigate',{url:'chrome-extension://'+extension.id+'/local-audit.html'});
  await until('document.title==="Local ratings audit"&&!!document.body&&!!chrome.storage',Boolean,15000);

  const origin='chrome-extension://'+extension.id;
  for(const [index,game] of games.entries()){
    if(smoke && index)break;
    const chess=new Chess();
    for(const move of game.moves.slice(0,smoke?24:undefined)){
      chess.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]});
    }
    const players=Object.fromEntries(game.players.map(p=>[p.color,p.rating]));
    chess.header('White','White','Black','Black','WhiteElo',String(players.w),'BlackElo',String(players.b));
    const pgn=chess.pgn();
    const order=['nnue','sf19lite'];
    if(index%2||smoke)order.reverse();
    for(const mode of index||smoke?['context']:['context','moves']){
      if(mode==='moves')order.reverse();
      for(const build of order){
        const id='paired-'+rows.length;
        const handoff={settingsResetFor040:true,tabStylesResetFor050:true,
          settings:{enginePath:build,ratingMode:mode,engineDepth:16,engineWorkers:workers,engineHash:16,
            engineSkill:20,classifyLines:1,depthBumped:true,sound:false,coachPlain:true,uiAnim:false},
          ['job:'+id]:{pgn,meta:{gameId:id},source:'pgn'}};
        await js('chrome.storage.local.clear()');
        await js('chrome.storage.local.set('+JSON.stringify(handoff)+')');
        const started=performance.now();
        await send('Page.navigate',{url:origin+'/analysis.html#'+id});
        let active=0;
        const status=`(()=>{const s=window.__S;return {ready:!!s?.calibrated?.w.rating&&!!s?.calibrated?.b.rating&&!s.analyzing,
          total:s?.total,error:s?.analysisError,workers:s?.evalEngines.length,progress:s?.progress}})()`;
        const state=await until(status,x=>{active=Math.max(active,x.workers||0);return x.ready;});
        const ms=performance.now()-started;
        assert.equal(active,workers);
        assert.equal(state.total,chess.history().length);
        assert.equal(state.progress,state.total);
        const info=await js(`(()=>{const s=window.__S;return {build:s.activeEngineBuild,mode:s.settings.ratingMode,
          fallback:s.engineFallbackBuild,hash:s.settings.engineHash,depth:s.settings.engineDepth,
          results:['w','b'].map(c=>{const r=s.calibrated[c];return [r.accuracy,r.rating,r.ratingMethod]}),
          labels:s.classif.slice(1),choices:s.bests.slice(0,s.total).map(b=>b.bestmove)}})()`);
        assert.equal(info.build,build);
        assert.equal(info.mode,mode);
        assert(!info.fallback);
        assert.equal(info.hash,16);
        assert.equal(info.depth,16);
        assert(info.results.every(([a,r])=>Number.isFinite(a)&&Number.isFinite(r)));
        await writeFile(root+'/'+id+'.json',json(info));
        const result={index,mode,build,ms,active,plies:state.total,methods:info.results.map(r=>r[2])};
        if(!smoke){
          const expected=(await readJson(baseline+'/scores-'+index+'.json'))[build];
          const timed=(await readJson(baseline+'/timing-'+index+'.json')).roots;
          assert.equal(info.labels.length,timed.length);
          assert.equal(info.choices.length,timed.length);
          result.changedChoices=info.choices.filter((m,i)=>m!==timed[i][build].bestmove).length;
          result.changedLabels=info.labels.filter((c,i)=>c!==expected.categories[i]).length;
          result.differences=info.results.map(([a,r,method],i)=>{
            const other=expected[mode][i];
            assert.equal(method,other.ratingMethod);
            return [a-other.accuracy,r-other.rating];
          });
        }
        rows.push(result);
        console.log(json(result));
        await send('Page.navigate',{url:origin+'/local-audit.html'});
        await until('document.title==="Local ratings audit"&&!!document.body&&!!chrome.storage',Boolean,15000);
      }
    }
  }
  assert.deepEqual(errors,[]);
  await writeFile(root+'/report.json',json({browser,smoke,rows}));
  console.log(browser,'OK');
}finally{
  if(chrome.exitCode===null&&chrome.signalCode===null){
    const exit=once(chrome,'exit');
    chrome.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
    const timer=setTimeout(()=>chrome.kill(),5000);
    await exit;
    clearTimeout(timer);
  }
}
