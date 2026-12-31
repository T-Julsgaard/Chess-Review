// Reuse the pinned DURABLE browser launcher and disposable profile guards.
// Build the scenario only in scratch. Refuse an unexpected source or patch target.
import {execFileSync} from 'node:child_process';
import {mkdtemp, writeFile, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const revision='f241be4238dca9e8a3292b97935361dd5e95aaf9';
const pinned=p=>execFileSync('git',['show',revision+':'+p],{encoding:'utf8',windowsHide:true});
const file='scripts/bench/engine-recovery-lifecycle';
const patch='docs/benchmarks/2026-12-30-engine-retirement/RECOVERY-LIFECYCLE.patch';
const scratch=await mkdtemp(resolve('scratch/recovery-lifecycle-'));
const helper='scripts/bench/engine-durable-firefox.mjs';
assert.equal((await readFile(helper,'utf8')).replaceAll('\r\n','\n'),pinned(helper));
const variant=process.argv.splice(2,1)[0];
assert(['prior','proposal'].includes(variant),'Choose prior or proposal, followed by browser(s)');
const earlier=patch.replace('RECOVERY-LIFECYCLE','RECOVERY-POLICY');
await writeFile(scratch+'/policy.patch',pinned(earlier));
const layers=[[earlier,scratch+'/policy.patch']];
if(variant==='proposal'){
  await writeFile(scratch+'/candidate.patch',(await readFile(patch,'utf8')).replaceAll('\r\n','\n'));
  layers.push([patch,scratch+'/candidate.patch']);
}
let src=pinned('scripts/bench/engine-durable.mjs');
function substitute(before,after){
  assert.equal(src.split(before).length,2,before);
  src=src.replace(before,()=>after);
}
function splice(start,end,after){
  const first=src.indexOf(start),last=src.indexOf(end,first);
  assert(first>=0&&last>first);
  substitute(src.slice(first,last),after);
}
for(const name of ['package-puzzles','package-inputs','load-unpacked'])
  substitute("'../"+name+".mjs'",JSON.stringify(pathToFileURL(resolve('scripts/'+name+'.mjs')).href));
substitute('716eb11a983aac498e2d70f1c12398d431fc573a',revision);
substitute("if(!browsers.length)browsers.push('chrome','firefox');","if(!browsers.length)browsers.push('firefox');");
splice('const runFiles=','const sources=',"const runFiles="+JSON.stringify([file+'.mjs',file+'-client.js',helper])+";\n");
splice('const phases=','const durable=',"const phases=['interrupt','evict','verify'];\n");
substitute('const prior=false;','const prior='+(variant==='prior')+';');
substitute('if(!prior||i<3)digests[p]','digests[p]');
substitute('begin<45000','begin<70000');
substitute(')),85000);',')),150000);');
substitute('const proposed=await readFile(durable);','const proposed=pinned(durable);');
substitute('  const manifest=JSON.parse',`
  for(const [path,policyFile] of ${JSON.stringify(layers)}){
  digests[path]=hash(await readFile(policyFile));
  const options=['--directory='+dir,'--whitespace=error-all',policyFile];
  assert.deepEqual(git(['apply','--numstat',...options]).split('\\n').map(l=>l.split('\\t').at(-1)),[dir+'/analysis.js']);
  git(['apply','--check',...options]);
  git(['apply',...options]);
  }
  const manifest=JSON.parse`);
splice('      probe:async function(){','  `+tabSource);',`
      request:journalRequest,show:showRecovery,update:updateLibrary,
      probe:typeof wasRemoved==='function'?wasRemoved:null};
`);
splice('        const ids=', '      if(event.expectedQuota)', `
        assert.deepEqual(Object.keys(disk).sort(),event.checkpoint==='interrupt'?['701','reference']:
          (prior?['701','702','703','cancel','reference']:['702','703','reference']));
        event.digests={};
        for(const [id,serialized] of Object.entries(disk)){
          const digest=hash(serialized);
          if(records.has(id)&&id!=='701')assert.equal(digest,records.get(id),'Changed library evidence');
          records.set(id,digest);
          event.digests[id]=digest;
        }
      }
`);
substitute('    rows.push({ok:true});',`
    assert.deepEqual(rows.filter(r=>r.checkpoint).map(r=>r.checkpoint),phases);
    const [first,evict,verify]=phases.map(phase=>rows.find(r=>r.checkpoint===phase));
    assert.equal(first.held,'702');
    assert.deepEqual([evict.reimported,evict.retry,evict.auto,evict.stale],[prior,prior,prior,prior]);
    assert.equal(evict.rowCount,500);
    assert.deepEqual(evict.digests,verify.digests);
    assert.equal(verify.persisted,true);
    rows.push({ok:true});`);
await writeFile(scratch+'/controller.mjs',src);
execFileSync(process.execPath,['--check',scratch+'/controller.mjs'],{windowsHide:true});
await import(pathToFileURL(scratch+'/controller.mjs').href);
