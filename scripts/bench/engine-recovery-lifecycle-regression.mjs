// Rerun the original restart scenarios and offline checks on the lifecycle draft.
// Wait for the first-install migration before seeding the test preferences.
import {execFileSync} from 'node:child_process';
import {mkdtemp, writeFile, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const revision='f241be4238dca9e8a3292b97935361dd5e95aaf9';
const oldRevision='716eb11a983aac498e2d70f1c12398d431fc573a';
const pinned=p=>execFileSync('git',['show',revision+':'+p],{encoding:'utf8',windowsHide:true});
const scratch=await mkdtemp(resolve('scratch/recovery-lifecycle-'));
const patch='docs/benchmarks/2026-12-30-engine-retirement/RECOVERY-LIFECYCLE.patch';
const policy=(await readFile(patch,'utf8')).replaceAll('\r\n','\n');
await writeFile(scratch+'/layer.patch',policy);
const earlier=patch.replace('RECOVERY-LIFECYCLE','RECOVERY-POLICY');
await writeFile(scratch+'/earlier.patch',pinned(earlier));
const source='scripts/bench/engine-durable';
for(const ext of ['.mjs','-client.js','-firefox.mjs']){
  assert.equal((await readFile(source+ext,'utf8')).replaceAll('\r\n','\n'),pinned(source+ext));
}
let script=pinned(source+'.mjs').replace(oldRevision,revision);
if(process.env.RECOVERY_LAUNCH_BEFORE){
  const deadline=Date.parse(process.env.RECOVERY_LAUNCH_BEFORE);
  assert(Number.isFinite(deadline),'Use an ISO timestamp for the optional browser launch deadline');
  const hook='async function start(browser,app,profile){';
  assert.equal(script.split(hook).length,2);
  script=script.replace(hook,hook+'\n  assert(Date.now()<'+deadline+',"Browser launch deadline reached");');
}
script=script.replace('begin<45000','begin<70000').replace(')),85000);',')),150000);');
assert(script.includes("const revision='"+revision+"'"));
for(const name of ['package-puzzles','package-inputs','load-unpacked'])
  script=script.replace("'../"+name+".mjs'",JSON.stringify(pathToFileURL(resolve('scripts/'+name+'.mjs')).href));
const marker='  const manifest=JSON.parse';
assert.equal(script.split(marker).length,2);
script=script.replace('const proposed=await readFile(durable);','const proposed=pinned(durable);');
const driver='+helpers+imports+sources[runFiles[1]];';
assert(script.includes(driver));
script=script.replace(driver,`+helpers+imports+
    "await until(async()=>(await store.get('settingsResetFor040')).settingsResetFor040,'install reset');\\n"+
    sources[runFiles[1]];`);
script=script.replace(marker,`
  for(const [path,policyFile] of ${JSON.stringify([[earlier,scratch+'/earlier.patch'],[patch,scratch+'/layer.patch']])}){
  digests[path]=hash(await readFile(policyFile));
  const options=['--directory='+dir,'--whitespace=error-all',policyFile];
  assert.deepEqual(git(['apply','--numstat',...options]).split('\\n').map(l=>l.split('\\t').at(-1)),[dir+'/analysis.js']);
  git(['apply','--check',...options]);
  git(['apply',...options]);
  }
`+marker);
const checker=pinned(source+'-check.mjs').replace(oldRevision,revision);
assert(checker.includes(revision));
await writeFile(scratch+'/check.mjs',checker);
script+='\nexecFileSync(process.execPath,['+JSON.stringify(scratch+'/check.mjs')+',...browsers.map(b=>root+"/"+b+".json")],{windowsHide:true,stdio:"inherit"});\n';
await writeFile(scratch+'/controller.mjs',script);
assert(process.argv.length===3&&['chrome','firefox'].includes(process.argv[2]),'Supply one browser');
await import(pathToFileURL(scratch+'/controller.mjs').href);
