// One web-ext instance per forced restart. Its debugger client and process
// listeners exit with this helper rather than accumulating in the controller.
import {cmd} from 'web-ext';
import {once} from 'node:events';
import {relative,dirname,resolve} from 'node:path';
import assert from 'node:assert/strict';
const [app,profile]=process.argv.slice(2).map(p=>resolve(p));
assert(process.send&&dirname(app)===dirname(profile));
const root=dirname(app);
const rel=p=>relative('.',p).replaceAll('\\','/');
assert(/^scratch\/durable-\w{6}\/app-\w{6}$/.test(rel(app)));
assert(/^scratch\/durable-\w{6}\/profile-\w{6}$/.test(rel(profile)));
const fx=await cmd.run({sourceDir:app,artifactsDir:root,firefoxProfile:profile,keepProfileChanges:true,
  firefox:process.env.FIREFOX_PATH||'C:/Program Files/Mozilla Firefox/firefox.exe',
  target:['firefox-desktop'],args:['-headless','-no-remote','-new-instance'],noReload:true,noInput:true,
  startUrl:['about:blank'],pref:{'browser.shell.checkDefaultBrowser':false,'browser.startup.page':0,
    'browser.sessionstore.resume_from_crash':false,'browser.tabs.warnOnClose':false}});
const proc=fx.extensionRunners[0].runningInfo.firefox;
assert(proc.pid&&proc.spawnargs.some(arg=>String(arg).replaceAll('\\','/').includes(profile.replaceAll('\\','/'))));
const instruction=once(process,'message');
const exit=once(proc,'exit');
process.once('disconnect',()=>{if(proc.exitCode===null&&proc.signalCode===null)proc.kill('SIGKILL');});
process.send({ready:true});
const [command]=await Promise.race([instruction,exit]);
assert.equal(command,'stop');
assert(proc.kill('SIGKILL'));
const [code,signal]=await exit;
process.send({code,signal},()=>process.disconnect());
