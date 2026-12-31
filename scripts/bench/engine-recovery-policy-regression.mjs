// Rerun the original restart scenarios and offline checks on the policy draft.
// Wait for the first-install migration before seeding the test preferences.
import {execFileSync} from 'node:child_process';
import {mkdtemp, writeFile, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const revision='8525b204084a7c7535afa4561ba61943d36d9567';
const oldRevision='716eb11a983aac498e2d70f1c12398d431fc573a';
const pinned=p=>execFileSync('git',['show',revision+':'+p],{encoding:'utf8',windowsHide:true});
const scratch=await mkdtemp(resolve('scratch/recovery-policy-'));
const patch='docs/benchmarks/2026-12-30-engine-retirement/RECOVERY-POLICY.patch';
const policy=(await readFile(patch,'utf8')).replaceAll('\r\n','\n');
await writeFile(scratch+'/layer.patch',policy);
const source='scripts/bench/engine-durable';
for(const ext of ['.mjs','-client.js','-firefox.mjs']){
  assert.equal((await readFile(source+ext,'utf8')).replaceAll('\r\n','\n'),pinned(source+ext));
}
let script=pinned(source+'.mjs').replace(oldRevision,revision);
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
  const policyFile=${JSON.stringify(scratch+'/layer.patch')};
  digests[${JSON.stringify(patch)}]=hash(await readFile(policyFile));
  const options=['--directory='+dir,'--whitespace=error-all',policyFile];
  assert.deepEqual(git(['apply','--numstat',...options]).split('\\n').map(l=>l.split('\\t').at(-1)),[dir+'/analysis.js']);
  git(['apply','--check',...options]);
  git(['apply',...options]);
`+marker);
const checker=pinned(source+'-check.mjs').replace(oldRevision,revision);
assert(checker.includes(revision));
await writeFile(scratch+'/check.mjs',checker);
script+='\nexecFileSync(process.execPath,['+JSON.stringify(scratch+'/check.mjs')+',...browsers.map(b=>root+"/"+b+".json")],{windowsHide:true,stdio:"inherit"});\n';
await writeFile(scratch+'/controller.mjs',script);
assert(process.argv.length===3&&['chrome','firefox'].includes(process.argv[2]),'Supply one browser');
await import(pathToFileURL(scratch+'/controller.mjs').href);
