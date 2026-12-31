// Reuse the pinned DURABLE browser launcher and disposable profile guards.
// Build the scenario only in scratch. Refuse an unexpected source or patch target.
import {execFileSync} from 'node:child_process';
import {mkdtemp, writeFile, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const revision='8525b204084a7c7535afa4561ba61943d36d9567';
const pinned=p=>execFileSync('git',['show',revision+':'+p],{encoding:'utf8',windowsHide:true});
const file='scripts/bench/engine-recovery-policy';
const patch='docs/benchmarks/2026-12-30-engine-retirement/RECOVERY-POLICY.patch';
const scratch=await mkdtemp(resolve('scratch/recovery-policy-'));
const helper='scripts/bench/engine-durable-firefox.mjs';
assert.equal((await readFile(helper,'utf8')).replaceAll('\r\n','\n'),pinned(helper));
const policy=(await readFile(patch,'utf8')).replaceAll('\r\n','\n');
await writeFile(scratch+'/policy.patch',policy);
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
splice('const phases=','const durable=',"const phases=['limits','actions','verify'];\n");
substitute('const proposed=await readFile(durable);','const proposed=pinned(durable);');
substitute('  const manifest=JSON.parse',`
  const policyFile=${JSON.stringify(scratch+'/policy.patch')};
  digests[${JSON.stringify(patch)}]=hash(await readFile(policyFile));
  const options=['--directory='+dir,'--whitespace=error-all',policyFile];
  assert.deepEqual(git(['apply','--numstat',...options]).split('\\n').map(l=>l.split('\\t').at(-1)),[dir+'/analysis.js']);
  git(['apply','--check',...options]);
  git(['apply',...options]);
  const manifest=JSON.parse`);
splice('      probe:async function(){','  `+tabSource);',`
      request:journalRequest,show:showRecovery,limits:recoveryLimits,
      checkpoint:withCheckpoint,protocol:importProtocol};
`);
splice('        const ids=', '      if(event.expectedQuota)', `
        assert.deepEqual(Object.keys(disk).sort(),event.checkpoint==='limits'?['reference']:['good','reference']);
        event.digests={};
        for(const [id,serialized] of Object.entries(disk)){
          const digest=hash(serialized);
          if(records.has(id))assert.equal(digest,records.get(id),'Changed library evidence');
          records.set(id,digest);
          event.digests[id]=digest;
        }
      }
`);
substitute('    rows.push({ok:true});',`
    assert.deepEqual(rows.filter(r=>r.checkpoint).map(r=>r.checkpoint),phases);
    const [limits,actions,verify]=phases.map(phase=>rows.find(r=>r.checkpoint===phase));
    assert.deepEqual([limits.rowCap,limits.byteCap,limits.oversize,limits.version1],[32,16777216,true,true]);
    assert.deepEqual([actions.writes,actions.searches,actions.residual,verify.backups],[1,0,0,0]);
    assert.equal(verify.persisted,true);
    rows.push({ok:true});`);
await writeFile(scratch+'/controller.mjs',src);
execFileSync(process.execPath,['--check',scratch+'/controller.mjs'],{windowsHide:true});
await import(pathToFileURL(scratch+'/controller.mjs').href);
