import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {baseline,fingerprint,hash,sources} from './source.mjs';
import {verify} from './oracle.mjs';

const roots=process.argv.slice(2).map(s=>s.replaceAll('\\','/'));
assert.equal(roots.length,2,'Provide one stock and one guarded run');
assert.notEqual(roots[0].toLowerCase(),roots[1].toLowerCase());
function replay(root){
  assert.match(root,/^research\/runs\/E382\/run-[A-Za-z0-9_-]+$/);
  const bytes=name=>readFileSync(root+'/'+name);
  const plan=JSON.parse(bytes('plan.json')),result=JSON.parse(bytes('result.json'));
  for(const [k,v] of Object.entries(plan))assert.deepEqual(result[k],v,k);
  assert.equal(result.run,root);
  assert.equal(result.baseline,baseline);
  assert.equal(result.logicalCPUs,1);
  assert.match(result.browser,/^Chrome\/\d+\./);
  assert.match(result.app,/^app-[A-Za-z0-9_-]+$/);
  assert(Date.parse(result.finished)>Date.parse(result.started));
  const {files,list,lock}=sources(result.ref,result.arm);
  assert.deepEqual(result.lock,lock);
  assert.deepEqual(fingerprint(root+'/'+result.app,list,files),result.packageHash);
  const raw=bytes('events.ndjson'),lifecycle=bytes('lifecycle.json');
  assert.equal(hash(raw),result.rawSha256);
  assert.equal(hash(lifecycle),result.lifecycleSha256);
  const events=raw.toString('utf8').trimEnd().split('\n').map(l=>JSON.parse(l));
  const summary=verify(events,JSON.parse(lifecycle),result.arm);
  for(const [k,v] of Object.entries(summary))assert.deepEqual(result[k],v,k);
  const {arm,run,started,finished,packageHash,rawSha256,lifecycleSha256}=result;
  return {result,session:{arm,run,started,finished,packageHash,rawSha256,lifecycleSha256,...summary}};
}
const [a,b]=roots.map(replay).sort((a,b)=>Number(b.result.arm==='stock')-Number(a.result.arm==='stock'));
assert.deepEqual([a.result.arm,b.result.arm],['stock','guarded']);
for(const k of ['ref','node','browser','cpu'])assert.equal(a.result[k],b.result[k],k);
assert.deepEqual(a.result.packageHash.engines,b.result.packageHash.engines);
assert.equal(a.result.lock.tree,b.result.lock.tree);
assert(Date.parse(a.result.finished)<=Date.parse(b.result.started)||Date.parse(b.result.finished)<=Date.parse(a.result.started));
const {ref,browser,cpu,node}=a.result;
const sessions=[a.session,b.session];
console.log(JSON.stringify({ref,baseline,synthetic:true,browser,cpu,node,
  digest:hash(JSON.stringify(sessions)),sessions},null,2));
