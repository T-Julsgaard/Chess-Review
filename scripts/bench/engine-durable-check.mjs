// Replay the durable WebExtension checkpoint evidence without opening a browser.
import {readFile} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const files=process.argv.slice(2);
assert(files.length,'Supply one or more browser.json traces from a durable run');
const expected=['import','quota','retry','lock','ack','tabs','stale','verify'];
const patch=await readFile('docs/benchmarks/2026-12-30-engine-retirement/DURABLE.patch');
for(const file of files){
  assert(/^scratch\/durable-\w{6}\/(chrome|firefox)\.json$/.test(relative('.',resolve(file)).replaceAll('\\','/')));
  const {revision,browser,rows,digests}=JSON.parse(await readFile(file,'utf8'));
  assert.equal(revision,'716eb11a983aac498e2d70f1c12398d431fc573a');
  const archived=await readFile(resolve(file,'..','durable.patch'));
  assert.equal(digests['docs/benchmarks/2026-12-30-engine-retirement/DURABLE.patch'],createHash('sha256').update(archived).digest('hex'));
  // Initial captures included one unchanged whitespace-only context line.
  // Removing that line changes the hunk address but no application content.
  const normalize=data=>data.toString('utf8').replaceAll('\r\n','\n').replace(
    '@@ -1057,6 +1057,6 @@ function terminalScore(fen, plyIndex) {\n   \n',
    '@@ -1058,5 +1058,5 @@ function terminalScore(fen, plyIndex) {\n');
  assert.equal(normalize(archived),normalize(patch));
  assert(rows.at(-1)?.ok&&!rows.some(row=>row.error),'Run did not finish normally');
  const boot=rows.filter(row=>row.extension);
  const completed=rows.filter(row=>row.checkpoint);
  const terminated=rows.filter(row=>row.exit);
  for(const series of [boot,completed,terminated])assert.deepEqual(series.map(row=>row.phase),expected);
  assert(terminated.every(row=>row.exit.signal==='SIGKILL'||(
    browser==='chrome'&&row.exit.treeStopped&&Number.isInteger(row.exit.code)&&row.exit.code!==0)));
  assert.equal(new Set(boot.map(x=>x.extension)).size,1);
  let paired=0;
  for(let i=1;i<boot.length;i++){
    const a=completed[i-1],z=boot[i];
    assert(z.restoredBeforeReview&&rows.indexOf(a)<rows.indexOf(terminated[i-1])&&rows.indexOf(terminated[i-1])<rows.indexOf(z));
    assert.deepEqual(z.digests,a.digests,'Stored record changed across restart');
    paired+=Object.keys(z.digests).length;
  }
  assert.equal(paired,44);
  const [first,quota,retry,lock,ack,tabs,stale,verify]=completed;
  assert(first.imported===1&&first.completed>0&&first.completed<first.total);
  assert.equal(quota.resumed,'2 of 2 analyzed');
  assert.equal(quota.archiveCalls,0);
  assert(retry.retained&&lock.waitingForLock&&lock.writes===1);
  assert.match(quota.expectedQuota,/^[0-9a-f]{64}$/);
  assert.equal(quota.expectedQuota,retry.savedQuota);
  assert.equal(quota.expectedQuota,lock.savedQuota);
  assert.match(lock.expectedLock,/^[0-9a-f]{64}$/);
  const recovered=rows.find(r=>r.recoveredLock);
  assert.equal(lock.expectedLock,recovered.savedLock);
  assert.notEqual(lock.digests.reference,recovered.digests.reference);
  assert(ack.writeAcknowledged&&tabs.noDuplicate&&tabs.conflict);
  const current=rows.find(r=>r.newTabCommitted);
  assert.notEqual(current.digests.reference,ack.digests.reference);
  for(const row of [tabs,stale,verify])assert.deepEqual(row.digests,current.digests);
  assert(stale.protected&&stale.noBackupWarning&&verify.blockedImport&&verify.dualFailureLost&&verify.verified);
  for(const id of ['701','legacy','protected'])for(const row of rows.filter(r=>r.digests))assert.equal(row.digests[id],first.digests[id]);
  const probe=rows.find(r=>r.probe).probe;
  assert.deepEqual(probe.map(p=>p.roots),[20,200]);
  console.log(browser,{restarts:boot.length-1,recordComparisons:paired,probe});
}
