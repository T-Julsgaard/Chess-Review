import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,basename,isAbsolute} from 'node:path';
import assert from 'node:assert/strict';
import {loadUnpacked} from '../../../scripts/load-unpacked.mjs';
import {ordinaryCheck} from './checks.mjs';

// Each execution owns its new profile. No attachment to existing tabs,
// existing browser sessions, remote debugging addresses or profile stores.
export async function collect({browser,app,out,run}) {
  assert.ok(['chrome','firefox'].includes(browser));
  const profile=join(process.cwd(),'disposable-profile');
  await mkdir(profile);
  const route='/'+randomUUID(),rows=[],done=Promise.withResolvers();
  done.promise.catch(()=>{});
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Access-Control-Allow-Origin','*');
    if(req.url!==route || req.method!=='POST') {res.writeHead(404).end();return;}
    try {
      let body='';
      for await(const part of req) {
        body+=part;
        assert.ok(body.length<32768,'Oversize browser reply');
      }
      const row=JSON.parse(body);
      if(row.failure) throw Error('Browser reported '+row.failure);
      if(!rows.length) ordinaryCheck(row,browser);
      else assert.ok(rows.length===1 && row.page==='developer','Unexpected browser page');
      rows.push(row);
      res.end('ok');
      if(rows.length===2) done.resolve(rows);
    } catch(error) {
      done.reject(error);
      res.writeHead(400).end();
    }
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  let chrome,firefox,timer;
  try {
    const endpoint='http://127.0.0.1:'+server.address().port+route;
    await writeFile(join(app,'callback.json'),JSON.stringify({endpoint}),{flag:'wx'});
    if(browser==='firefox') {
      const file=process.env.FIREFOX_PATH || 'C:/Program Files/Mozilla Firefox/firefox.exe';
      assert.ok(isAbsolute(file) && basename(file).toLowerCase()==='firefox.exe');
      firefox=await run({sourceDir:app,artifactsDir:out,firefoxProfile:profile,keepProfileChanges:true,
        firefox:file,target:['firefox-desktop'],args:['-headless','-no-remote','-new-instance'],
        noReload:true,noInput:true,startUrl:['about:blank'],
        pref:{'browser.shell.checkDefaultBrowser':false,'browser.startup.page':0}});
      const proc=firefox.extensionRunners[0].runningInfo.firefox;
      assert.ok(proc.pid && proc.spawnargs.some(s=>String(s).replaceAll('\\','/').includes(profile.replaceAll('\\','/'))));
      proc.once('exit',()=>done.reject(Error('Firefox exited')));
    } else {
      const file=process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
      assert.ok(isAbsolute(file) && basename(file).toLowerCase()==='chrome.exe');
      chrome=spawn(file,['--headless=new','--no-first-run','--no-default-browser-check','--disable-sync',
        '--disable-background-networking','--disable-component-update','--disable-background-timer-throttling',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-pipe',
        '--enable-unsafe-extension-debugging','--user-data-dir='+profile,'about:blank'],
        {windowsHide:true,stdio:['ignore','ignore','pipe','pipe','pipe']});
      chrome.once('error',done.reject);
      chrome.once('exit',()=>done.reject(Error('Chrome exited')));
      chrome.stderr.resume();
      chrome.stdio[3].on('error',done.reject);
      const id=await loadUnpacked(chrome,app);
      chrome.stdio[4].resume();
      const url='chrome-extension://'+id+'/audit.html';
      chrome.stdio[3].write(JSON.stringify({id:2,method:'Target.createTarget',params:{url}})+'\0');
    }
    timer=setTimeout(()=>done.reject(Error('Browser page limit reached')),180000);
    return await done.promise;
  } finally {
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
    if(firefox) await firefox.exit();
    if(chrome?.pid && chrome.exitCode===null && chrome.signalCode===null) {
      assert.ok(chrome.spawnargs.includes('--user-data-dir='+profile));
      const exit=once(chrome,'exit');
      const stop=setTimeout(()=>chrome.kill(),5000);
      chrome.stdio[3].write(JSON.stringify({id:3,method:'Browser.close'})+'\0');
      try {await exit;} finally {clearTimeout(stop);}
    }
  }
}
