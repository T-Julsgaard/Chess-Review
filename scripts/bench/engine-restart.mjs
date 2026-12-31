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
import {cmd} from 'web-ext';
import {packagePuzzles} from '../package-puzzles.mjs';
import {extensionEntries,privatePackagePath} from '../package-inputs.mjs';
import {loadUnpacked} from '../load-unpacked.mjs';

const revision='1eba82fba4a7a5c7620d71c36dbd2e5eebd65c99';
const docs='docs/benchmarks/2026-12-30-engine-retirement/';
const patches=['review-build','uci-reliability','preservation','preservation-stress'].map(n=>docs+n+'.patch');
const prior=process.argv.includes('--prior');
const browsers=process.argv.slice(2).filter(n=>n!=='--prior');
if(!browsers.length)browsers.push('chrome','firefox');
const git=args=>execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trim();
const pinned=file=>execFileSync('git',['show',revision+':'+file],{encoding:'utf8',windowsHide:true});
const hash=data=>createHash('sha256').update(data).digest('hex');
const root=await mkdtemp(resolve('scratch/restart-'));
const posix=p=>relative('.',p).replaceAll('\\','/');
assert(/^scratch\/restart-\w+$/.test(posix(root)));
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
const runFiles=['.mjs','-client.js','-tab.js'].map(s=>'scripts/bench/engine-restart'+s);
const sources=Object.fromEntries(await Promise.all(runFiles.map(async path=>[path,await readFile(path,'utf8')])));
const digests=Object.fromEntries(Object.entries(sources).map(([k,data])=>[k,hash(data)]));
for(const [i,p] of patches.entries())if(!prior||i<3)digests[p]=hash(await readFile(root+'/layer-'+i+'.patch'));
const replace=(s,old,next)=>{assert(s.includes(old),'Missing pinned hook '+old);return s.replace(old,next);};
const phases=prior?['import','quota','tabs','verify']:['import','quota','tabs','lock','ack','verify'];
async function prepare(app,browser,endpoint){
  execFileSync('tar',['-xf',archive,'-C',app],{windowsHide:true});
  const dir=posix(app);
  assert(/^scratch\/restart-\w+\/app-\w+$/.test(dir));
  const targets=[['analysis.js'],['engine/uci.js'],['analysis.js'],['analysis.js','lib/library-import.js']];
  for(const [i,paths] of targets.entries()){
    if(prior&&i===3)continue;
    const args=['--directory='+dir,'--exclude=*/tests/engine.test.mjs','--whitespace=error-all',root+'/layer-'+i+'.patch'];
    const changed=git(['apply','--numstat',...args]).split('\n').map(l=>l.trim().split('\t').at(-1)).sort();
    assert.deepEqual(changed,paths.map(p=>dir+'/'+p));
    git(['apply','--check',...args]);
    git(['apply',...args]);
  }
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
  const helpers=replace(previous.slice(0,before),"enginePath:'sf19lite'","enginePath:preferred");
  const imports=replace(replace(stress.slice(begin,end),'async function imports(x,ids,firstPgn)','async function imports(x,ids,expected)'),
    "if(firstPgn)games[0].pgn=firstPgn;","").replace("'Import '+ids.length+' '","'Import '+expected+' '");
  const driver='const endpoint='+JSON.stringify(endpoint)+',prior='+prior+';\n'+helpers+imports+sources[runFiles[1]];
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
  const analysis=await readFile(app+'/analysis.js','utf8');
  const hashes={};
  for(const path of ['analysis.js','lib/library-import.js','engine/uci.js','engine/stockfish-nnue.wasm','engine/stockfish-19-lite-single.wasm']){
    hashes[path]=hash(await readFile(app+'/'+path));
  }
  await writeFile(app+'/analysis.js','import {wrapStorage} from "./storage.js";\n'+
    replace(analysis,'local:screenPreview.storage}} : platformAPI;','local:screenPreview.storage}} : wrapStorage(platformAPI);'));
  await appendFile(app+'/analysis.js',`
    globalThis.recovery={S, activeEngineName, saveToLibrary, startAnalysis, applyGame,
      libraryImportHooks, retryReviewSaves, pending:_pendingReviewSaves};
  `+sources[runFiles[2]]);
  const html=await readFile(app+'/analysis.html','utf8');
  const tag='<script type="module" src="analysis.js"></script>';
  await writeFile(app+'/analysis.html',replace(html,tag,'<script src="faults.js"></script>'+tag));
  return hashes;
}

async function start(browser,app,profile){
  if(browser==='firefox'){
    const fx=await cmd.run({sourceDir:app,artifactsDir:root,firefoxProfile:profile,keepProfileChanges:true,
      firefox:process.env.FIREFOX_PATH||'C:/Program Files/Mozilla Firefox/firefox.exe',
      target:['firefox-desktop'],args:['-headless','-no-remote','-new-instance'],noReload:true,noInput:true,
      startUrl:['about:blank'],pref:{'browser.shell.checkDefaultBrowser':false,'browser.startup.page':0,
        'browser.sessionstore.resume_from_crash':false,'browser.tabs.warnOnClose':false}});
    const proc=fx.extensionRunners[0].runningInfo.firefox;
    return {proc};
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
  const exit=once(proc,'exit');
  assert(proc.kill('SIGKILL'));
  let timer;
  try{
    return await Promise.race([exit,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Browser did not exit')),12000);})]);
  }finally{clearTimeout(timer);}
}

for(const browser of browsers){
  assert(['chrome','firefox'].includes(browser));
  const app=await mkdtemp(root+'/app-'),profile=await mkdtemp(root+'/profile-');
  const route='/'+randomUUID(),rows=[],records=new Map();
  let active,extensionId;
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
        assert.deepEqual(Object.keys(disk).sort(),ids.sort(),'Incomplete or unexpected stored games');
        event.digests={};
        for(const [id,serialized] of Object.entries(disk)){
          const digest=hash(serialized),before=records.get(id);
          const changed=id==='reference'&&(
            event.newTabCommitted||event.checkpoint==='ack'||(prior&&event.checkpoint==='tabs'));
          if(changed)assert(before&&before!==digest,'Expected different scoring evidence');
          else if(before)assert.equal(digest,before,'Previously saved review changed: '+id);
          else assert(['import','quota'].includes(event.checkpoint),'Unexpected initial snapshot');
          records.set(id,digest);
          event.digests[id]=digest;
        }
      }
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
      const owned=await start(browser,app,profile);
      const {proc}=owned;
      const unexpected=()=>task.reject(Error('Browser exited before '+phase+' checkpoint'));
      proc.once('exit',unexpected);
      const timer=setTimeout(()=>task.reject(Error('Timed out during '+phase)),55000);
      try{
        await ready;
      }finally{
        clearTimeout(timer);
        proc.removeListener('exit',unexpected);
        active=null;
        if(proc.exitCode===null&&proc.signalCode===null){
          const [code,signal]=await stop(owned,profile);
          rows.push({phase,exit:{code,signal}});
          console.log(browser,phase,'exit',code,signal);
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
