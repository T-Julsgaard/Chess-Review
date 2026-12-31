// Abrupt browser process restart study. Run from the repository root.
// Each browser gets its own fresh profile and a pinned disposable export.
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,appendFile} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {once} from 'node:events';
import {randomUUID,createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
// Firefox uses a fresh web-ext helper for each launch.
import {packagePuzzles} from '../package-puzzles.mjs';
import {extensionEntries,privatePackagePath} from '../package-inputs.mjs';
import {loadUnpacked} from '../load-unpacked.mjs';

const revision='716eb11a983aac498e2d70f1c12398d431fc573a';
const docs='docs/benchmarks/2026-12-30-engine-retirement/';
const patches=['review-build','uci-reliability','preservation','preservation-stress'].map(n=>docs+n+'.patch');
const prior=false;
const browsers=process.argv.slice(2);
if(!browsers.length)browsers.push('chrome','firefox');
const git=args=>execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trim();
const pinned=file=>execFileSync('git',['show',revision+':'+file],{encoding:'utf8',windowsHide:true});
const hash=data=>createHash('sha256').update(data).digest('hex');
const root=await mkdtemp(resolve('scratch/durable-'));
const posix=p=>relative('.',p).replaceAll('\\','/');
assert(/^scratch\/durable-\w+$/.test(posix(root)));
console.log(root);
for(const module of ['package-puzzles','package-inputs','load-unpacked']){
  const file='scripts/'+module+'.mjs';
  assert.equal((await readFile(file,'utf8')).replaceAll('\r\n','\n'),pinned(file));
}
const files=git(['ls-tree','-r','--name-only',revision,'--',...extensionEntries]).split('\n');
assert(!files.some(privatePackagePath));
const archive=root+'/app.tar';
git(['archive','--format=tar','--output='+archive,revision,'--',...extensionEntries]);
for(const [i,p] of patches.entries())await writeFile(root+'/layer-'+i+'.patch',pinned(p));
const runFiles=['.mjs','-client.js','-firefox.mjs'].map(s=>'scripts/bench/engine-durable'+s);
const sources=Object.fromEntries(await Promise.all(runFiles.map(async path=>[path,await readFile(path,'utf8')])));
const digests=Object.fromEntries(Object.entries(sources).map(([k,data])=>[k,hash(data)]));
for(const [i,p] of patches.entries())if(!prior||i<3)digests[p]=hash(await readFile(root+'/layer-'+i+'.patch'));
const replace=(s,old,next)=>{assert(s.includes(old),'Missing pinned hook '+old);return s.replace(old,next);};
const phases=['import','quota','retry','lock','ack','tabs','stale','verify'];
const durable=docs+'DURABLE.patch';
const proposed=await readFile(durable);
digests[durable]=hash(proposed);
await writeFile(root+'/durable.patch',proposed);
async function prepare(app,browser,endpoint){
  execFileSync('tar',['-xf',archive,'-C',app],{windowsHide:true});
  const dir=posix(app);
  assert(/^scratch\/durable-\w+\/app-\w+$/.test(dir));
  const targets=[['analysis.js'],['engine/uci.js'],['analysis.js'],['analysis.js','lib/library-import.js']];
  for(const [i,paths] of targets.entries()){

    const args=['--directory='+dir,'--exclude=*/tests/engine.test.mjs','--whitespace=error-all',root+'/layer-'+i+'.patch'];
    const changed=git(['apply','--numstat',...args]).split('\n').map(l=>l.trim().split('\t').at(-1)).sort();
    assert.deepEqual(changed,paths.map(p=>dir+'/'+p));
    git(['apply','--check',...args]);
    git(['apply',...args]);
  }
  const opts=['--directory='+dir,'--whitespace=error-all',root+'/durable.patch'];
  const paths=git(['apply','--numstat',...opts]).split('\n').map(l=>l.trim().split('\t').at(-1)).sort();
  assert.deepEqual(paths,[dir+'/analysis.js',dir+'/lib/library-import.js']);
  git(['apply','--check',...opts]);
  git(['apply',...opts]);
  const manifest=JSON.parse(await readFile(app+'/manifest.json','utf8'));
  manifest.host_permissions=['http://127.0.0.1/*'];
  if(browser==='firefox'){
    delete manifest.background.service_worker;
    delete manifest.minimum_chrome_version;
    manifest.permissions=manifest.permissions.filter(p=>p!=='offscreen');
  }else{
    delete manifest.browser_specific_settings;
    delete manifest.background.scripts;
  }
  await writeFile(app+'/manifest.json',JSON.stringify(manifest));
  await packagePuzzles(app);
  const bg=await readFile(app+'/background.js','utf8');
  const launch=browser==='firefox'?'browserAPI.tabs.create({url:browserAPI.runtime.getURL("restart.html")})':'undefined';
  await writeFile(app+'/background.js',replace(replace(bg,'if (details?.reason !== "install") return ready;',''),
    'ready.then(() => openBlankWorkspaceTab())','ready.then(() => '+launch+')'));
  await writeFile(app+'/restart.html','<!doctype html><meta charset="utf-8"><body><script type="module" src="restart.js"></script>');
  const previous=pinned('scripts/bench/engine-preservation-client.js');
  const stress=pinned('scripts/bench/engine-preservation-stress-client.js');
  const before=previous.indexOf('const change='),begin=stress.indexOf('async function imports('),end=stress.indexOf('\ntry{');
  assert(before>0&&begin>0&&end>begin);
  const helpers=replace(previous.slice(0,before),"enginePath:'sf19lite'","enginePath:preferred").replace('begin<18000','begin<45000');
  const imports=replace(replace(stress.slice(begin,end),'async function imports(x,ids,firstPgn)','async function imports(x,ids,expected)'),
    "if(firstPgn)games[0].pgn=firstPgn;","").replace("'Import '+ids.length+' '","'Import '+expected+' '");
  const tabSource=pinned('scripts/bench/engine-restart-tab.js');
  const driver='const endpoint='+JSON.stringify(endpoint)+',prior='+prior+';\n'+helpers+imports+sources[runFiles[1]];
  execFileSync(process.execPath,['--input-type=module','--check'],{input:driver,windowsHide:true});
  await writeFile(app+'/restart.js',driver);
  const faults=pinned('scripts/bench/engine-browser-recovery-faults.js');
  await writeFile(app+'/faults.js',replace(faults,'log.go++;',`log.go++;
    if(window.holdGame&&window.recovery.S.meta.gameId===window.holdGame&&window.recovery.S.completed>=1){
      log.held=true;
      return;
    }`));
  const storage=pinned('scripts/bench/engine-preservation-stress-storage.js');
  await writeFile(app+'/storage.js',replace(storage,'await local.set(items);',
    'await local.set(items); if(ids.length&&fault.afterSave)await fault.afterSave(items);'));
  let analysis=await readFile(app+'/analysis.js','utf8');
  const hashes={};
  for(const path of ['analysis.js','lib/library-import.js','engine/uci.js','engine/stockfish-nnue.wasm','engine/stockfish-19-lite-single.wasm']){
    hashes[path]=hash(await readFile(app+'/'+path));
  }
  analysis=replace(analysis,'async function journalRequest(method, value) {',`
    const checkpointTimings=[];
    async function journalRequest(method,value){
      if(window.failJournal&&method==='put')throw Error('Synthetic recovery storage failure');
      const start=performance.now();
      const result=await timedJournalRequest(method,value);
      if(method==='put'||method==='delete')checkpointTimings.push({
        method,kind:value?.kind,ms:+(performance.now()-start).toFixed(2),
        bytes:method==='put'?new TextEncoder().encode(JSON.stringify(value)).length:0
      });
      return result;
    }
    async function timedJournalRequest(method, value) {
  `);
  await writeFile(app+'/analysis.js','import {wrapStorage} from "./storage.js";\n'+
    replace(analysis,'local:screenPreview.storage}} : platformAPI;','local:screenPreview.storage}} : wrapStorage(platformAPI);'));
  await appendFile(app+'/analysis.js',`
    globalThis.recovery={S, activeEngineName, saveToLibrary, startAnalysis, applyGame,
      libraryImportHooks, retryReviewSaves, pending:_pendingReviewSaves,
      journal:()=>journalRequest("getAll"),checkpointTimings,
      probe:async function(){
        const reference=(await journalRequest("getAll")).find(e=>e.kind==="save");
        if(!reference)throw Error('Missing checkpoint for timing');
        const costs=[];
        for(const repeats of [1,10]){
          const copy=structuredClone(reference);
          copy.id=crypto.randomUUID();
          copy.payload.checkpointId=copy.id;
          const {analysis,source}=copy.payload;
          for(const key of ["bests","evals"]){
            const values=analysis[key];
            analysis[key]=Array.from({length:repeats},()=>structuredClone(values.slice(0,-1))).flat().concat(values.at(-1));
          }
          source.json=reviewStorageValue(analysis);
          const samples=[];
          for(let i=0;i<18;i++){
            const start=performance.now();
            const bytes=new TextEncoder().encode(JSON.stringify(copy)).length;
            await journalRequest("put",copy);
            await journalRequest("delete",copy.id);
            if(i>=3)samples.push(performance.now()-start);
            if(i===17){
              samples.sort((a,b)=>a-b);
              costs.push({roots:analysis.bests.length-1,bytes,medianMs:+samples[7].toFixed(2),maxMs:+samples.at(-1).toFixed(2)});
            }
          }
        }
        return costs;
      }};
  `+tabSource);
  const html=await readFile(app+'/analysis.html','utf8');
  const tag='<script type="module" src="analysis.js"></script>';
  await writeFile(app+'/analysis.html',replace(html,tag,'<script src="faults.js"></script>'+tag));
  return hashes;
}

async function start(browser,app,profile){
  if(browser==='firefox'){
    const proc=spawn(process.execPath,[runFiles[2],app,profile],{
      windowsHide:true,stdio:['ignore','inherit','inherit','ipc']});
    const result=await Promise.race([once(proc,'message'),once(proc,'exit')]);
    assert(result[0]?.ready,'Temporary add-on launcher exited before connection');
    return {proc,helper:true};
  }
  const exe=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const proc=spawn(exe,['--headless=new','--no-first-run','--no-default-browser-check',
    '--disable-sync','--disable-background-networking','--disable-background-timer-throttling',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--disable-session-crashed-bubble',
    '--remote-debugging-pipe','--enable-unsafe-extension-debugging','--user-data-dir='+profile,'about:blank'],
    {windowsHide:true,stdio:['ignore','ignore','pipe','pipe','pipe']});
  proc.stderr.resume();
  try{
    const id=await loadUnpacked(proc,app);
    const url='chrome-extension://'+id+'/restart.html';
    proc.stdio[4].resume();
    proc.stdio[3].write(JSON.stringify({id:2,method:'Target.createTarget',params:{url}})+'\0');
    return {proc};
  }catch(error){if(proc.exitCode===null&&proc.signalCode===null)proc.kill();throw error;}
}
async function stop(owned,profile){
  const {proc}=owned;
  // Only the child returned by this invocation, in this newly allocated profile.
  assert(proc?.pid&&profile.startsWith(root+'/profile-'));
  assert(proc.spawnargs.some(arg=>String(arg).replaceAll('\\','/').includes(profile.replaceAll('\\','/'))));
  assert.equal(proc.exitCode,null);
  assert.equal(proc.signalCode,null);
  if(owned.helper){
    const exit=once(proc,'exit');
    const reply=once(proc,'message');
    proc.send('stop');
    const [closed]=await Promise.race([reply,exit]);
    assert.equal(closed.signal,'SIGKILL');
    await exit;
    return [closed.code,closed.signal];
  }
  const exit=once(proc,'exit');
  if(process.platform==='win32'){
    // Chrome can leave descendants holding the dedicated profile on Windows.
    // Scope the termination to the checked, newly spawned headless PID tree.
    assert(proc.spawnargs.includes('--headless=new')&&proc.spawnargs.includes('--user-data-dir='+profile));
    assert(Number.isSafeInteger(proc.pid)&&proc.pid>0);
    try{
      execFileSync('taskkill.exe',['/PID',String(proc.pid),'/T','/F'],{windowsHide:true,timeout:30000,stdio:'pipe'});
      owned.treeStopped=true;
    }catch(error){
      // A child can already be gone when taskkill traverses the tree. Require
      // confirmation for this exact parent plus its process exit below.
      const output=String(error.stdout||'');
      const parent=output.split(/\r?\n/).some(line=>
        line.startsWith('SUCCESS: The process with PID '+proc.pid+' ')&&line.includes('has been terminated'));
      if(parent&&String(error.stderr).includes('There is no running instance of the task.')){
        owned.treeStopped=true;
        owned.childExited=true;
      }else{
        if(proc.exitCode===null&&proc.signalCode===null)proc.kill('SIGKILL');
        throw error;
      }
    }
  }else assert(proc.kill('SIGKILL'));
  let timer;
  try{
    return await Promise.race([exit,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Browser did not exit')),120000);})]);
  }finally{clearTimeout(timer);}
}

for(const browser of browsers){
  assert(['chrome','firefox'].includes(browser));
  const app=await mkdtemp(root+'/app-'),profile=await mkdtemp(root+'/profile-');
  const route='/'+randomUUID(),rows=[],records=new Map();
  let active,extensionId,expectedQuota,expectedLock;
  const server=createServer(async(req,res)=>{
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Cache-Control','no-store');
    if(!active||req.url!==route){res.writeHead(404).end();return;}
    const task=active;
    try{
      if(req.method==='GET'){
        assert(!task.claimed,'Duplicate controller');
        task.claimed=true;
        res.end(JSON.stringify({phase:task.phase,token:route}));
        return;
      }
      assert.equal(req.method,'POST');
      let body='';
      for await(const part of req){body+=part;if(body.length>1000000)throw Error('Oversize event');}
      const {disk,...event}=JSON.parse(body);
      if(event.extension){
        if(!extensionId)extensionId=event.extension;
        assert.equal(event.extension,extensionId,'Extension ID changed');
      }
      if(disk){
        const ids=['701','legacy','protected','reference'];
        if(!['import','quota'].includes(task.phase)||event.checkpoint==='quota')ids.push('702','703');
        if(['ack','tabs','stale','verify'].includes(task.phase)||event.checkpoint==='lock')ids.push('quota');
        assert.deepEqual(Object.keys(disk).sort(),ids.sort(),'Incomplete or unexpected stored games');
        event.digests={};
        for(const [id,serialized] of Object.entries(disk)){
          const digest=hash(serialized),before=records.get(id);
          const changed=id==='reference'&&(
            event.newTabCommitted||event.checkpoint==='ack'||event.recoveredLock);
          if(changed)assert(before&&before!==digest,'Expected different scoring evidence');
          else if(before)assert.equal(digest,before,'Previously saved review changed: '+id);
          else assert(['import','quota','lock'].includes(event.checkpoint),'Unexpected initial snapshot');
          records.set(id,digest);
          event.digests[id]=digest;
        }
      }
      if(event.expectedQuota)expectedQuota=event.expectedQuota;
      if(event.savedQuota)assert(expectedQuota&&event.savedQuota===expectedQuota,'Recovered quota result changed');
      if(event.expectedLock)expectedLock=event.expectedLock;
      if(event.savedLock)assert(expectedLock&&event.savedLock===expectedLock,'Recovered lock result changed');
      rows.push({phase:task.phase,...event});
      const {digests:ignored,...display}=event;
      console.log(browser,task.phase,JSON.stringify(display));
      if(event.error)throw Error(event.error);
      if(event.checkpoint){
        assert(disk&&event.checkpoint===task.phase);
        task.resolve();
        // Keep the checkpoint request open until the process dies. In particular
        // the lock and post-ack hooks must not return to the application.
        return;
      }
      res.end('ok');
    }catch(error){task.reject(error);res.writeHead(500).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let hashes;
  try{
    hashes=await prepare(app,browser,'http://127.0.0.1:'+server.address().port+route);
    for(const phase of phases){
      const task={phase,claimed:false};
      const ready=new Promise((resolve,reject)=>Object.assign(task,{resolve,reject}));
      ready.catch(()=>{});
      active=task;
      let owned;
      for(let attempt=0;!owned;attempt++){
        try{owned=await start(browser,app,profile);}
        catch(error){
          if(task.claimed||attempt>=2||browser!=='firefox')throw error;
          rows.push({phase,launchRetry:attempt+1});
          await delay(4000);
        }
      }
      const {proc}=owned;
      const unexpected=()=>task.reject(Error('Browser exited before '+phase+' checkpoint'));
      proc.once('exit',unexpected);
      const timer=setTimeout(()=>task.reject(Error('Timed out during '+phase)),85000);
      try{
        await ready;
      }finally{
        clearTimeout(timer);
        proc.removeListener('exit',unexpected);
        active=null;
        if(proc.exitCode===null&&proc.signalCode===null){
          const at=Date.now();
          const [code,signal]=await stop(owned,profile);
          const elapsedMs=Date.now()-at;
          assert(signal==='SIGKILL'||(owned.treeStopped&&Number.isInteger(code)&&code!==0));
          rows.push({phase,exit:{code,signal,elapsedMs,treeStopped:!!owned.treeStopped,childExited:!!owned.childExited}});
          console.log(browser,phase,'exit',code,signal,elapsedMs);
        }
        await delay(800);
      }
    }
    rows.push({ok:true});
  }finally{
    server.closeAllConnections();
    server.close();
    await writeFile(root+'/'+browser+'.json',JSON.stringify({revision,browser,prior,digests,hashes,rows},null,2));
  }
}
