// Check terminal events and digests for a paired lifecycle run. No browser is opened.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const revision='f241be4238dca9e8a3292b97935361dd5e95aaf9';
const hash=data=>createHash('sha256').update(data).digest('hex');
const docs='docs/benchmarks/2026-12-30-engine-retirement/';
const sources=['scripts/bench/engine-recovery-lifecycle.mjs','scripts/bench/engine-recovery-lifecycle-client.js',
  'scripts/bench/engine-durable-firefox.mjs',...['review-build','uci-reliability','preservation',
    'preservation-stress','DURABLE','RECOVERY-POLICY'].map(p=>docs+p+'.patch')];
const files=process.argv.slice(2);
assert(files.length,'Supply one or more browser.json traces from a paired lifecycle run');
const pairs=new Map();
for(const file of files){
  const run=JSON.parse(await readFile(file,'utf8'));
  const {rows,browser,digests,hashes,prior}=run;
  assert.equal(typeof prior,'boolean');
  const expected=prior?sources:[...sources,docs+'RECOVERY-LIFECYCLE.patch'];
  assert.equal(run.revision,revision);
  assert(['chrome','firefox'].includes(browser));
  assert.deepEqual(Object.keys(digests).sort(),[...expected].sort());
  for(const path of expected){
    const data=path.includes('recovery-lifecycle')||path.includes('RECOVERY-LIFECYCLE')
      ? await readFile(path,'utf8')
      : execFileSync('git',['show',revision+':'+path],{encoding:'utf8',windowsHide:true});
    const lf=data.replaceAll('\r\n','\n');
    assert([lf,lf.replaceAll('\n','\r\n')].map(hash).includes(digests[path]),'Source changed '+path);
  }
  if(!pairs.has(browser))pairs.set(browser,new Map());
  assert(!pairs.get(browser).has(prior),'Duplicate variant');
  pairs.get(browser).set(prior,hashes);
  assert(rows.at(-1)?.ok&&!rows.some(row=>row.error),'Run did not finish normally');
  const boot=rows.filter(r=>r.extension),done=rows.filter(r=>r.checkpoint),end=rows.filter(r=>r.exit);
  for(const series of [boot,done,end])assert.deepEqual(series.map(r=>r.phase),['interrupt','evict','verify']);
  assert.equal(new Set(boot.map(r=>r.extension)).size,1);
  for(let i=0;i<3;i++){
    assert.equal(done[i].checkpoint,boot[i].phase);
    assert(rows.indexOf(boot[i])<rows.indexOf(done[i])&&rows.indexOf(done[i])<rows.indexOf(end[i]));
    if(i>0)assert(rows.indexOf(end[i-1])<rows.indexOf(boot[i]));
    const {exit}=end[i];
    assert(exit.signal==='SIGKILL'||(browser==='chrome'&&exit.treeStopped&&Number.isInteger(exit.code)&&exit.code!==0));
  }
  const [first,evict,verify]=done;
  assert.equal(first.held,'702');
  assert(first.completed>0&&first.completed<first.total);
  assert.deepEqual(Object.keys(first.digests).sort(),['701','reference']);
  assert.deepEqual(evict.joined,prior?['701','702','703']:['702','703']);
  assert.deepEqual([evict.reimported,evict.retry,evict.auto,evict.stale,evict.cleanup],
    [prior,prior,prior,prior,!prior]);
  assert.equal(evict.rowCount,500);
  assert(verify.persisted);
  assert.equal(evict.digests.reference,first.digests.reference);
  assert.deepEqual(evict.digests,verify.digests);
  assert.deepEqual(Object.keys(verify.digests).sort(),
    prior?['701','702','703','cancel','reference']:['702','703','reference']);
  for(const digest of Object.values(verify.digests))assert.match(digest,/^[0-9a-f]{64}$/);
  if(!prior)assert(evict.history>=4&&evict.historyBytes>0);
  console.log(browser,{prior,restarts:2,analyzed:evict.joined,staleSave:evict.stale,retry:evict.retry});
}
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
