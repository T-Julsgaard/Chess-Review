// Reuse the pinned DURABLE browser launcher and disposable profile guards.
// Build the scenario only in scratch. Refuse an unexpected source or patch target.
import {execFileSync} from 'node:child_process';
import {mkdtemp, writeFile, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const evidence='f47add5a25e450376d46298d734d335cbf14f001';
const revision='f241be4238dca9e8a3292b97935361dd5e95aaf9';
const pinned=p=>execFileSync('git',['show',revision+':'+p],{encoding:'utf8',windowsHide:true});
const file='scripts/bench/engine-recovery-boundary';
const patch='docs/benchmarks/2026-12-30-engine-retirement/RECOVERY-BOUNDARY.patch';
const scratch=await mkdtemp(resolve('scratch/recovery-boundary-'));
const helper='scripts/bench/engine-durable-firefox.mjs';
assert.equal((await readFile(helper,'utf8')).replaceAll('\r\n','\n'),pinned(helper));
const variant=process.argv.splice(2,1)[0];
assert(['prior','proposal'].includes(variant),'Choose prior or proposal, followed by browser(s)');
const earlier=patch.replace('RECOVERY-BOUNDARY','RECOVERY-POLICY');
const lifecycle=patch.replace('RECOVERY-BOUNDARY','RECOVERY-LIFECYCLE');
const reference=execFileSync('git',['show',evidence+':'+lifecycle],{windowsHide:true});
await writeFile(scratch+'/lifecycle.patch',reference);
await writeFile(scratch+'/policy.patch',pinned(earlier));
const layers=[[earlier,scratch+'/policy.patch'],[lifecycle,scratch+'/lifecycle.patch']];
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
splice('const phases=','const durable=',"const phases=['window','race','interrupt','verify'];\n");
substitute('const prior=false;','const prior='+(variant==='prior')+';');
substitute('if(!prior||i<3)digests[p]','digests[p]');
substitute('begin<45000','begin<70000');
substitute(')),85000);',')),150000);');
if(process.env.RECOVERY_LAUNCH_BEFORE){
  const deadline=Date.parse(process.env.RECOVERY_LAUNCH_BEFORE);
  assert(Number.isFinite(deadline),'Use an ISO timestamp for the optional browser launch deadline');
  const hook='async function start(browser,app,profile){';
  substitute(hook,hook+'\n  assert(Date.now()<'+deadline+',"Browser launch deadline reached");');
}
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
// Pause only the synthetic profile's native library write or removal.
substitute("  const storage=pinned('scripts/bench/engine-preservation-stress-storage.js');",`
  let storage=pinned('scripts/bench/engine-preservation-stress-storage.js');
  storage=replace(storage,'await local.set(items);',\`
      if(fault.beforeSet) await fault.beforeSet(items);
      if(fault.rejectMarker && items.reviewRecoveryClearV1?.schema)throw Error('Synthetic marker refusal');
      await local.set(items);\`);
  storage=replace(storage,'remove:local.remove.bind(local),',\`
    async remove(keys){
      await local.remove(keys);
      if(Array.isArray(keys)&&keys.includes("library")&&fault.afterClearRemove)await fault.afterClearRemove();
    },\`);
`);
splice('      probe:async function(){','  `+tabSource);',`
      request:journalRequest,show:showRecovery,update:updateLibrary,
      probe:wasRemoved,protocol:importProtocol,
      clear:async options=>{
        const local=browserAPI.storage.local;
        if(!(await local.get("boundarySentinel")).boundarySentinel)throw Error("No synthetic fixture");
        if(typeof clearReviewData==="function")return clearReviewData(options);
        // Control only. E321 did not have a public or internal clear action.
        if(options?.confirmed!==true)return false;
        const keys=Object.keys(await local.get(null)).filter(key=>key.startsWith("analysis:"));
        await local.remove(["library","reviewRecoveryLifecycle",...keys]);
        for(const row of await journalRequest("list"))await journalRequest("delete",row.id);
        return true;
      }};
`);
splice('        const ids=', '      if(event.expectedQuota)', `
        assert.deepEqual(Object.keys(disk).sort(),['journal','primary']);
        event.digests={};
        for(const [id,serialized] of Object.entries(disk)){
          assert.equal(typeof serialized,'string');
          event.digests[id]=hash(serialized);
        }
        if(event.restored){
          const previous=rows.filter(r=>r.checkpoint).at(-1);
          assert.deepEqual(event.digests,previous.digests,'Records changed across restart');
        }
      }
`);
substitute('    rows.push({ok:true});',`
    assert.deepEqual(rows.filter(r=>r.checkpoint).map(r=>r.checkpoint),phases);
    const [window,race,interrupt,verify]=phases.map(phase=>rows.find(r=>r.checkpoint===phase));
    assert.deepEqual([window.atLimit,window.overLimit,window.latest],[true,false,true]);
    assert.deepEqual([race.resurrected,race.orphan,race.serialized],[prior,prior,!prior]);
    assert.equal(interrupt.intent,!prior);
    assert.deepEqual([verify.pending,verify.saved],[prior?2:0,1]);
    rows.push({ok:true});`);
await writeFile(scratch+'/controller.mjs',src);
execFileSync(process.execPath,['--check',scratch+'/controller.mjs'],{windowsHide:true});
await import(pathToFileURL(scratch+'/controller.mjs').href);
