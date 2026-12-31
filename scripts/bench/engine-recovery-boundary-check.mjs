// Check terminal events and digests for a paired boundary run. No browser is opened.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const evidence='f47add5a25e450376d46298d734d335cbf14f001';
const revision='f241be4238dca9e8a3292b97935361dd5e95aaf9';
const hash=data=>createHash('sha256').update(data).digest('hex');
const docs='docs/benchmarks/2026-12-30-engine-retirement/';
const sources=['scripts/bench/engine-recovery-boundary.mjs','scripts/bench/engine-recovery-boundary-client.js',
  'scripts/bench/engine-durable-firefox.mjs',...['review-build','uci-reliability','preservation',
    'preservation-stress','DURABLE','RECOVERY-POLICY','RECOVERY-LIFECYCLE'].map(p=>docs+p+'.patch')];
const files=process.argv.slice(2);
const split=files.indexOf('--regressions');
const regressions=split<0?[]:files.splice(split).slice(1);
if(split>=0)assert(regressions.length,'Missing regression traces');
assert(files.length,'Supply the browser.json traces from a paired boundary or reload run');
const groups={boundary:new Map(),reload:new Map()};
for(const file of files){
  const run=JSON.parse(await readFile(file,'utf8'));
  const {rows,browser,digests,hashes,prior}=run;
  assert.equal(typeof prior,'boolean');
  const reload=!!digests['scripts/bench/engine-recovery-boundary-reload.mjs'];
  const pairs=reload?groups.reload:groups.boundary;
  const expected=reload?sources.map(p=>p.replace('recovery-boundary','recovery-boundary-reload')):[...sources];
  if(reload||!prior)expected.push(docs+'RECOVERY-BOUNDARY.patch');
  if(reload&&!prior)expected.push(docs+'RECOVERY-BOUNDARY-RELOAD.patch');
  assert.equal(run.revision,revision);
  assert(['chrome','firefox'].includes(browser));
  assert.deepEqual(Object.keys(digests).sort(),[...expected].sort());
  for(const path of expected){
    const data=path.includes('recovery-boundary')||path.includes('RECOVERY-BOUNDARY')
      ? await readFile(path,'utf8')
      : execFileSync('git',['show',(path.includes('RECOVERY-LIFECYCLE')?evidence:revision)+':'+path],{encoding:'utf8',windowsHide:true});
    const lf=data.replaceAll('\r\n','\n');
    assert([lf,lf.replaceAll('\n','\r\n')].map(hash).includes(digests[path]),'Source changed '+path);
  }
  if(!pairs.has(browser))pairs.set(browser,new Map());
  assert(!pairs.get(browser).has(prior),'Duplicate variant');
  pairs.get(browser).set(prior,hashes);
  assert(rows.at(-1)?.ok&&!rows.some(row=>row.error),'Run did not finish normally');
  const boot=rows.filter(r=>r.extension),done=rows.filter(r=>r.checkpoint),end=rows.filter(r=>r.exit);
  const phases=reload?['clear','remove','discard','retry','pending']:['window','race','interrupt','verify'];
  for(const series of [boot,done,end])assert.deepEqual(series.map(r=>r.phase),phases);
  assert.equal(new Set(boot.map(r=>r.extension)).size,1);
  for(let i=0;i<phases.length;i++){
    assert.equal(boot[i].prior,prior);
    assert.match(boot[i].ua,browser==='chrome'?/HeadlessChrome\//:/Firefox\//);
    assert.equal(done[i].checkpoint,boot[i].phase);
    assert(rows.indexOf(boot[i])<rows.indexOf(done[i])&&rows.indexOf(done[i])<rows.indexOf(end[i]));
    if(i>0)assert(rows.indexOf(end[i-1])<rows.indexOf(boot[i]));
    const {exit}=end[i];
    assert(exit.signal==='SIGKILL'||(browser==='chrome'&&exit.treeStopped&&Number.isInteger(exit.code)&&exit.code!==0));
  }
  for(const sample of done)for(const key of ['primary','journal'])assert.match(sample.digests[key],/^[0-9a-f]{64}$/);
  if(reload){
    const [clear,remove,discard,retry,pending]=done;
    assert(clear.ordinaryReload&&retry.retryRestored);
    assert(!retry.starts&&!retry.blank&&retry.autoSaved&&retry.retained&&!retry.remaining);
    for(const result of [clear,remove,discard,pending]){
      assert.deepEqual([result.autoSaved,result.blank,result.starts>0],[prior,!prior,prior]);
      assert.equal(result.retained,prior||result===pending);
      assert.equal(result.remaining,Number(prior&&result===pending));
    }
    assert.equal(pending.manual,!prior);
    console.log(browser,{prior,nativeReloads:6,recreated:[clear,remove,discard].filter(r=>r.autoSaved).length,
      pendingSearches:pending.starts,manual:pending.manual});
    continue;
  }
  for(let i=1;i<4;i++){
    assert(boot[i].restored);
    for(const key of ['analyses','indexed','pending','intent','digests'])
      assert.deepEqual(boot[i][key],done[i-1][key],'Changed across restart '+key);
  }
  const [window,race,crash,verify]=done;
  assert.deepEqual([window.atLimit,window.overLimit,window.latest,window.head,window.retained,
    window.indexed,window.pending,window.searches],[true,false,true,513,512,3,2,0]);
  assert.deepEqual(window.analyses,['analysis:at-limit','analysis:current','analysis:reference']);
  assert.equal(window.ledgerBytes,34376);
  assert.deepEqual([race.resurrected,race.orphan,race.serialized,race.markerTests,race.intent],
    [prior,prior,!prior,!prior,false]);
  assert.deepEqual([race.analyses,race.indexed,race.pending],prior?[['analysis:reference'],3,1]:[[],0,0]);
  assert.deepEqual([crash.analyses,crash.indexed,crash.pending,crash.intent],[[],0,prior?2:1,!prior]);
  assert.deepEqual([verify.analyses,verify.indexed,verify.pending,verify.intent],[['analysis:new-review'],1,prior?2:0,false]);
  console.log(browser,{prior,restarts:3,head:window.head,staleRows:race.indexed,remaining:verify.pending});
}
for(const pairs of Object.values(groups)){
  for(const [browser,pair] of pairs){
    assert(pair.has(true)&&pair.has(false),'Supply prior and proposal for '+browser);
    const {'analysis.js':old,...before}=pair.get(true);
    const {'analysis.js':draft,...after}=pair.get(false);
    assert.notEqual(old,draft);
    assert.deepEqual(before,after,'Unrelated browser artifact changed');
  }
  if(pairs.has('chrome')&&pairs.has('firefox')){
    for(const prior of [true,false]){
      assert.deepEqual(pairs.get('chrome').get(prior),pairs.get('firefox').get(prior),
        'Application hashes differ between browsers');
    }
  }
}
for(const [browser,pair] of groups.reload){
  if(groups.boundary.has(browser))assert.deepEqual(groups.boundary.get(browser).get(false),pair.get(true),
    'Reload comparator differs from coordinated clear proposal');
}
// Optional extra runs must use the same complete application as the guarded
// reload candidate. Each controller also checks its own scenario assertions.
const verified=new Set();
for(const file of regressions){
  const run=JSON.parse(await readFile(file,'utf8'));
  const {browser,hashes,rows,prior,digests}=run;
  assert.equal(prior,false);
  assert.equal(run.revision,revision);
  assert.deepEqual(hashes,groups.reload.get(browser)?.get(false),'Wrong regression build');
  for(const name of ['RECOVERY-BOUNDARY','RECOVERY-BOUNDARY-RELOAD']){
    const path=docs+name+'.patch';
    const source=(await readFile(path,'utf8')).replaceAll('\r\n','\n');
    assert.equal(digests[path],hash(source));
  }
  assert(rows.at(-1)?.ok&&!rows.some(r=>r.error));
  const boot=rows.filter(r=>r.extension),done=rows.filter(r=>r.checkpoint),end=rows.filter(r=>r.exit);
  const suite={window:'boundary',interrupt:'lifecycle',import:'durable'}[done[0].phase];
  const id=browser+'-'+suite;
  assert(suite&&!verified.has(id),'Unknown or duplicate suite');
  verified.add(id);
  const phases={
    boundary:['window','race','interrupt','verify'],
    lifecycle:['interrupt','evict','verify'],
    durable:['import','quota','retry','lock','ack','tabs','stale','verify']
  }[suite];
  for(const series of [boot,done,end])assert.deepEqual(series.map(r=>r.phase),phases);
  assert.equal(new Set(boot.map(r=>r.extension)).size,1);
  let compared=0;
  for(let i=0;i<phases.length;i++){
    assert.equal(done[i].checkpoint,boot[i].phase);
    assert(rows.indexOf(boot[i])<rows.indexOf(done[i])&&rows.indexOf(done[i])<rows.indexOf(end[i]));
    const {exit}=end[i];
    assert(exit.signal==='SIGKILL'||(browser==='chrome'&&exit.treeStopped&&Number.isInteger(exit.code)&&exit.code!==0));
    if(!i)continue;
    assert(rows.indexOf(end[i-1])<rows.indexOf(boot[i]));
    if(suite!=='lifecycle'){
      assert.deepEqual(boot[i].digests,done[i-1].digests,'Changed record across regression restart');
      compared+=Object.keys(boot[i].digests).length;
    }
  }
  if(suite==='boundary'){
    const [window,race,crash,verify]=done;
    assert(window.atLimit&&!window.overLimit&&window.latest&&window.head===513&&window.retained===512);
    assert(!race.resurrected&&!race.orphan&&race.serialized&&race.markerTests);
    assert(crash.intent&&crash.pending===1&&!verify.intent&&verify.pending===0&&verify.saved===1);
  }else if(suite==='lifecycle'){
    const [first,evict,verify]=done;
    assert(first.held==='702'&&evict.rowCount===500&&evict.cleanup&&verify.persisted);
    assert.deepEqual(evict.joined,['702','703']);
    assert(!evict.reimported&&!evict.retry&&!evict.auto&&!evict.stale);
    assert.deepEqual(evict.digests,verify.digests);
  }else{
    const [first,quota,retry,lock,ack,tabs,stale,verify]=done;
    assert.equal(compared,44);
    assert(first.imported===1&&quota.resumed==='2 of 2 analyzed'&&quota.archiveCalls===0);
    assert(retry.retained&&lock.writes===1&&lock.waitingForLock&&ack.writeAcknowledged);
    assert.equal(quota.expectedQuota,retry.savedQuota);
    assert.equal(quota.expectedQuota,lock.savedQuota);
    assert.equal(lock.expectedLock,rows.find(r=>r.recoveredLock).savedLock);
    assert(tabs.noDuplicate&&tabs.conflict&&stale.protected&&stale.noBackupWarning);
    assert(verify.blockedImport&&verify.dualFailureLost&&verify.verified);
  }
  console.log(id,'passed');
}
