// Historical review audit using the recovery harness. Only temporary copies under ignored scratch are modified.
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,cp,readFile,writeFile,appendFile} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {cmd} from 'web-ext';
import {packagePuzzles} from '../package-puzzles.mjs';
import {extensionEntries,privatePackagePath} from '../package-inputs.mjs';
import {loadUnpacked} from '../load-unpacked.mjs';
import {engineConfig} from '../../tools/calibration/engine.mjs';
import {hashFile} from '../../tools/calibration/io.mjs';

const browsers=process.argv.slice(2);
if(!browsers.length)browsers.push('chrome','firefox');
const patches=['review-build','uci-reliability'].map(n=>'docs/benchmarks/2026-12-30-engine-retirement/'+n+'.patch');
const preservation='docs/benchmarks/2026-12-30-engine-retirement/preservation.patch';
const git=args=>execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trim();
const root=await mkdtemp(resolve('scratch/preservation-'));
console.log(root);
for(const browser of browsers) {
  assert(['chrome','edge','firefox'].includes(browser));
  const revision=git(['rev-parse','HEAD']);
  const app=await mkdtemp(root+'/app-');
  const profile=await mkdtemp(root+'/profile-');
  for(const name of extensionEntries)await cp(name,app+'/'+name,{recursive:true,filter:f=>!privatePackagePath(f)});
  const dir=relative('.',app).replaceAll('\\','/');
  assert(/^scratch\/preservation-\w+\/app-\w+$/.test(dir));
  const args=['--directory='+dir,'--exclude=*/tests/engine.test.mjs','--whitespace=error-all',...patches];
  const targets=git(['apply','--numstat',...args]).split('\n').map(l=>l.trim().split('\t').at(-1)).sort();
  assert.deepEqual(targets,[dir+'/analysis.js',dir+'/engine/uci.js']);
  git(['apply','--check',...args]);
  git(['apply',...args]);
  const option=['--directory='+dir,'--whitespace=error-all',preservation];
  const files=git(['apply','--numstat',...option]).split('\n').map(l=>l.trim().split('\t').at(-1));
  assert.deepEqual(files,[dir+'/analysis.js']);
  git(['apply','--check',...option]);
  git(['apply',...option]);
  const engines=await Promise.all(['stockfish-nnue','stockfish-19-lite-single'].map(n=>engineConfig(app+'/engine/'+n+'.js')));
  const hashes={};
  for(const p of [...patches,preservation,'scripts/bench/engine-browser-recovery-faults.js',app+'/engine/uci.js',app+'/analysis.js',
    ...['.mjs','-client.js'].map(suffix=>'scripts/bench/engine-preservation'+suffix)]){
    hashes[relative('.',p)]=await hashFile(p);
  }
  const rows=[];
  const path='/'+randomUUID();
  const server=createServer(async(req,res)=>{
    if(req.url!==path||req.method!=='POST'){res.writeHead(404).end();return;}
    let body='';
    for await(const part of req){body+=part;if(body.length>8000){res.writeHead(413).end();return;}}
    const row=JSON.parse(body);
    rows.push(row); console.log(browser,JSON.stringify(row));
    res.setHeader('Access-Control-Allow-Origin','*');res.end('ok');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let chromium,firefox;
  try {
    const endpoint='http://127.0.0.1:'+server.address().port+path;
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
    const source=await readFile(app+'/background.js','utf8');
    const handoff='ready.then(() => openBlankWorkspaceTab())';
    assert(source.includes(handoff));
    await writeFile(app+'/background.js',source.replace(handoff,
      'ready.then(() => browserAPI.tabs.create({url:browserAPI.runtime.getURL("recovery.html")}))'));
    await writeFile(app+'/recovery.html','<!doctype html><meta charset="utf-8"><body><script type="module" src="recovery.js"></script>');
    const base='scripts/bench/engine-preservation-';
    await writeFile(app+'/recovery.js','const endpoint='+JSON.stringify(endpoint)+';\n'+await readFile(base+'client.js','utf8'));
    await cp('scripts/bench/engine-browser-recovery-faults.js',app+'/faults.js');
    const html=await readFile(app+'/analysis.html','utf8');
    const tag='<script type="module" src="analysis.js"></script>';
    assert(html.includes(tag));
    await writeFile(app+'/analysis.html',html.replace(tag,'<script src="faults.js"></script>'+tag));
    await appendFile(app+'/analysis.js',`
      globalThis.recovery={S, activeEngineName, getHelperEngine, resetHelperEngine, saveToLibrary, startAnalysis, applyGame, canMountSavedReview, currentGameId, closeReviewGame};
    `);
    if(browser==='firefox'){
      firefox=await cmd.run({sourceDir:app,artifactsDir:root,firefoxProfile:profile,keepProfileChanges:true,
        firefox:process.env.FIREFOX_PATH||'C:/Program Files/Mozilla Firefox/firefox.exe',
        target:['firefox-desktop'],args:['-headless','-no-remote','-new-instance'],noReload:true,noInput:true,
        startUrl:['about:blank'],pref:{'browser.shell.checkDefaultBrowser':false,'browser.startup.page':0}});
    }else{
      const executable=browser==='edge'?process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':
        process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
      chromium=spawn(executable,['--headless=new','--no-first-run','--no-default-browser-check',
        ...(browser==='edge'?[]:['--disable-sync','--disable-background-networking','--disable-background-timer-throttling',
          '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']),
        '--remote-debugging-pipe','--enable-unsafe-extension-debugging','--user-data-dir='+profile,'about:blank'],
        {windowsHide:true,stdio:['ignore','ignore','pipe','pipe','pipe']});
      let diagnostics='';
      chromium.stderr.on('data',chunk=>{diagnostics=(diagnostics+chunk).slice(-1800);});
      try { await loadUnpacked(chromium,app); }
      catch(error){
        await delay(250);
        await writeFile(root+'/'+browser+'-startup.log',diagnostics);
        console.log('Startup exit status',chromium.exitCode,chromium.signalCode);
        throw error;
      }
    }
    for(let i=0;i<1500&&!rows.at(-1)?.done;i++)await delay(100);
    assert(rows.at(-1)?.ok,'Preservation audit failed or timed out: '+browser);
  } finally {
    server.close();
    if(chromium?.exitCode===null&&chromium.signalCode===null){
      const exit=once(chromium,'exit');
      chromium.kill();await exit;
    }
    if(firefox)await firefox.exit();
    await writeFile(root+'/'+browser+'.json',JSON.stringify({revision,browser,hashes,engines,rows},null,2));
  }
}
