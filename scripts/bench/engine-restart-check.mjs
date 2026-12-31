// Offline check of a paired E313 and E313 + write-guard run.
// Pass the scratch directories printed by engine-restart.mjs.
import {readFile,readdir} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import assert from 'node:assert/strict';

const counts={launches:0,restarts:0,recordsCompared:0};
const seen=new Set(),inputs=new Map(),outputs=new Map();
function compare(map,key,value){
  if(map.has(key))assert.equal(value,map.get(key),'Inconsistent input '+key);
  map.set(key,value);
}
for(const dir of process.argv.slice(2)){
  assert(/^scratch\/restart-\w+$/.test(relative('.',resolve(dir)).replaceAll('\\','/')));
  for(const name of await readdir(dir)){
    if(!['chrome.json','firefox.json'].includes(name))continue;
    const {revision,browser,prior,digests,hashes,rows}=JSON.parse(await readFile(resolve(dir,name),'utf8'));
    assert.equal(revision,'1eba82fba4a7a5c7620d71c36dbd2e5eebd65c99');
    assert.equal(name,browser+'.json');
    assert.equal(typeof prior,'boolean');
    assert(rows.at(-1)?.ok&&!rows.some(r=>r.error),'Incomplete or failed run');
    const key=browser+(prior?'-prior':'-guard');
    assert(!seen.has(key),'Duplicate run '+key);
    seen.add(key);
    assert.equal(Object.keys(digests).length,prior?6:7);
    for(const [path,v] of Object.entries(digests))compare(inputs,path,v);
    for(const [path,v] of Object.entries(hashes))compare(outputs,(path.startsWith('engine/')?'':prior+' ')+path,v);
    const phases=prior?['import','quota','tabs','verify']:['import','quota','tabs','lock','ack','verify'];
    const snapshots=rows.filter(r=>r.checkpoint);
    const exits=rows.filter(r=>r.exit);
    const startup=rows.filter(r=>r.extension);
    assert.deepEqual(snapshots.map(r=>r.checkpoint),phases);
    assert.deepEqual(exits.map(r=>r.phase),phases);
    assert.deepEqual(startup.map(r=>r.phase),phases);
    assert.equal(new Set(startup.map(r=>r.extension)).size,1);
    assert(exits.every(r=>r.exit.signal==='SIGKILL'));
    let compared=0;
    for(let i=1;i<phases.length;i++){
      const before=snapshots[i-1],after=startup[i];
      assert(rows.indexOf(before)<rows.indexOf(exits[i-1])&&rows.indexOf(exits[i-1])<rows.indexOf(after));
      assert(after.restoredBeforeReview);
      assert.equal(Object.keys(before.digests).length,i===1?4:6);
      assert.deepEqual(after.digests,before.digests,'Restart evidence differs');
      compared+=Object.keys(before.digests).length;
    }
    const [imported,quota,tabs]=snapshots;
    assert.equal(imported.imported,1);
    assert(imported.completed>0&&imported.completed<imported.total);
    assert.equal(quota.manualResume,'2 of 2 analyzed');
    assert(quota.protected&&quota.unsavedWarning&&tabs.unsavedQueueLost&&tabs.distinctTabs);
    assert.equal(tabs.conflict,!prior);
    assert.equal(tabs.afterRetry,prior?'sf19lite':'nnue');
    const committed=rows.find(r=>r.newTabCommitted);
    assert.equal(committed.build,'nnue');
    assert.notEqual(committed.digests.reference,quota.digests.reference);
    assert.equal(committed.digests.reference===tabs.digests.reference,!prior);
    const last=snapshots.at(-1);
    assert(last.verified&&last.workerStarts===0);
    for(const id of ['legacy','protected','701']){
      for(const row of rows.filter(r=>r.digests))assert.equal(row.digests[id],imported.digests[id]);
    }
    if(!prior){
      const lock=snapshots[3],ack=snapshots[4];
      assert(lock.waitingForLock&&lock.pendingBuild==='sf19lite'&&lock.stored==='nnue');
      assert.deepEqual(lock.digests,tabs.digests);
      assert(ack.writeAcknowledged&&!ack.readBackBeforeExit);
      assert.notEqual(ack.digests.reference,lock.digests.reference);
      assert.deepEqual(last.digests,ack.digests);
      assert(last.discard.discarded&&last.discard.restored&&last.discard.workerStarts===0);
      assert(last.discard.held>0&&last.discard.held<last.discard.total);
    }
    counts.launches+=phases.length;
    counts.restarts+=phases.length-1;
    counts.recordsCompared+=compared;
    console.log(key,{restarts:phases.length-1,recordsCompared:compared,afterRetry:tabs.afterRetry,discard:last.discard});
  }
}
assert.equal(seen.size,4,'Supply a prior and guard run for both Chrome and Firefox');
assert.notEqual(outputs.get('true analysis.js'),outputs.get('false analysis.js'));
console.log('Verified',counts);
