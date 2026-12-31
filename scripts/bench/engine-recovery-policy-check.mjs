// Check terminal events and digests for a policy run. No browser is opened.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const revision='8525b204084a7c7535afa4561ba61943d36d9567';
const hash=data=>createHash('sha256').update(data).digest('hex');
const docs='docs/benchmarks/2026-12-30-engine-retirement/';
const sources=['scripts/bench/engine-recovery-policy.mjs','scripts/bench/engine-recovery-policy-client.js',
  'scripts/bench/engine-durable-firefox.mjs',...['review-build','uci-reliability','preservation',
    'preservation-stress','DURABLE','RECOVERY-POLICY'].map(p=>docs+p+'.patch')];
const files=process.argv.slice(2);
assert(files.length,'Supply one or more browser.json traces from a policy run');
let baseline;
for(const file of files){
  const run=JSON.parse(await readFile(file,'utf8'));
  const {rows,browser,digests,hashes}=run;
  assert.equal(run.revision,revision);
  // The uninstrumented policy export with LF or CRLF line endings.
  assert(['07921bdea2ffc917af580c35d9c217b7ac71c7b542d641c9acbe9b43de7bbfb9',
    '48f9524ff3c1a250f9d8413c51c8e823e6b1483d33ef1519d496c02c575f3361']
    .includes(hashes['analysis.js']),'Unexpected policy application');
  assert(['chrome','firefox'].includes(browser));
  assert.deepEqual(Object.keys(digests).sort(),[...sources].sort());
  for(const path of sources){
    const data=path.includes('recovery-policy')||path.includes('RECOVERY-POLICY')
      ? await readFile(path,'utf8')
      : execFileSync('git',['show',revision+':'+path],{encoding:'utf8',windowsHide:true});
    const lf=data.replaceAll('\r\n','\n');
    assert([lf,lf.replaceAll('\n','\r\n')].map(hash).includes(digests[path]),'Source changed '+path);
  }
  if(baseline)assert.deepEqual(hashes,baseline,'Different tested applications');
  baseline=hashes;
  assert(rows.at(-1)?.ok&&!rows.some(row=>row.error),'Run did not finish normally');
  const boot=rows.filter(r=>r.extension),done=rows.filter(r=>r.checkpoint),end=rows.filter(r=>r.exit);
  for(const series of [boot,done,end])assert.deepEqual(series.map(r=>r.phase),['limits','actions','verify']);
  assert.equal(new Set(boot.map(r=>r.extension)).size,1);
  for(let i=0;i<3;i++){
    assert.equal(done[i].checkpoint,boot[i].phase);
    assert(rows.indexOf(boot[i])<rows.indexOf(done[i])&&rows.indexOf(done[i])<rows.indexOf(end[i]));
    if(i>0)assert(rows.indexOf(end[i-1])<rows.indexOf(boot[i]));
    const {exit}=end[i];
    assert(exit.signal==='SIGKILL'||(browser==='chrome'&&exit.treeStopped&&Number.isInteger(exit.code)&&exit.code!==0));
  }
  const [cap,actions,verify]=done;
  assert.deepEqual([cap.version1,cap.rowCap,cap.byteCap,cap.oversize],[true,32,16777216,true]);
  assert(actions.confirmed&&actions.lockProtected&&actions.staleProtected&&actions.overlapProtected);
  assert.deepEqual([actions.writes,actions.searches,actions.residual,verify.backups,verify.persisted],[1,0,0,0,true]);
  assert.deepEqual(Object.keys(cap.digests),['reference']);
  assert.deepEqual(Object.keys(actions.digests).sort(),['good','reference']);
  assert.equal(actions.digests.reference,cap.digests.reference);
  assert.deepEqual(verify.digests,actions.digests);
  for(const digest of Object.values(verify.digests))assert.match(digest,/^[0-9a-f]{64}$/);
  console.log(browser,{restarts:2,capMiB:cap.byteCap/1048576,writes:actions.writes,remaining:verify.backups});
}
