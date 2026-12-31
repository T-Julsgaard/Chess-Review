// Layer the reload policy on the coordinated clear in both disposable arms.
import {readFile,mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const base='scripts/bench/engine-recovery-boundary';
const scratch=await mkdtemp(resolve('scratch/recovery-boundary-reload-'));
let src=(await readFile(base+'.mjs','utf8')).replaceAll('\r\n','\n');
function replace(before,after){
  assert.equal(src.split(before).length,2,before);
  src=src.replace(before,()=>after);
}
replace("const file='"+base+"';","const file='"+base+"-reload';");
replace("if(variant==='proposal'){",`
await writeFile(scratch+'/boundary.patch',(await readFile(patch,'utf8')).replaceAll('\\r\\n','\\n'));
layers.push([patch,scratch+'/boundary.patch']);
if(variant==='proposal'){
  const extra=patch.replace('BOUNDARY','BOUNDARY-RELOAD');`);
replace("await writeFile(scratch+'/candidate.patch',(await readFile(patch,",
  "await writeFile(scratch+'/candidate.patch',(await readFile(extra,");
replace("layers.push([patch,scratch+'/candidate.patch']);","layers.push([extra,scratch+'/candidate.patch']);");
replace("['window','race','interrupt','verify']","['clear','remove','discard','retry','pending']");
const first=src.indexOf('    const [window,race,interrupt,verify]=');
const last=src.indexOf('    rows.push({ok:true});',first);
assert(first>0&&last>first);
replace(src.slice(first,last),`    const [clear,remove,discard,retry,pending]=phases.map(phase=>rows.find(r=>r.checkpoint===phase));
    assert(clear.ordinaryReload&&retry.retryRestored);
    for(const result of [clear,remove,discard,pending]){
      assert.equal(result.autoSaved,prior);
      assert.equal(result.starts>0,prior);
      assert.equal(result.blank,!prior);
    }
    assert.equal(pending.manual,!prior);
`);
await writeFile(scratch+'/launch.mjs',src);
await import(pathToFileURL(scratch+'/launch.mjs').href);
