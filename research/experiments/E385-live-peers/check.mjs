import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {baseline,fingerprint,hash,sources} from './source.mjs';
import {verify} from './oracle.mjs';
import {verifyLifecycle} from './lifecycle.mjs';

const roots=process.argv.slice(2).map(s=>s.replaceAll('\\','/'));
assert.equal(roots.length,2,'Provide two completed disposable run directories');
assert.notEqual(roots[0].toLowerCase(),roots[1].toLowerCase());
function replay(root){
  assert.match(root,/^research\/runs\/E385\/run-[A-Za-z0-9_-]+$/);
  const bytes=name=>readFileSync(root+'/'+name);
  const plan=JSON.parse(bytes('plan.json')),result=JSON.parse(bytes('result.json'));
  for(const [k,v] of Object.entries(plan))assert.deepEqual(result[k],v,k);
  assert.equal(result.run,root);
  assert.equal(result.baseline,baseline);
  assert.equal(result.logicalCPUs,1);
  assert.match(result.browser,/^Chrome\/\d+\./);
  assert.match(result.app,/^app-[A-Za-z0-9_-]+$/);
  assert(Date.parse(result.finished)>Date.parse(result.started));
  const {files,list,lock}=sources(result.ref);
  assert.deepEqual(result.lock,lock);
  assert.deepEqual(fingerprint(root+'/'+result.app,list,files),result.packageHash);
  const raw=bytes('events.ndjson');
  assert.equal(hash(raw),result.rawSha256);
  const events=raw.toString('utf8').trimEnd().split('\n').map(l=>JSON.parse(l));
  const summary=verify(events,result.remaining);
  const log=bytes('lifecycle.ndjson');
  assert.equal(hash(log),result.lifecycleSha256);
  const lifecycle=log.toString('utf8').trimEnd().split('\n').map(l=>JSON.parse(l));
  assert.deepEqual(result.closure,verifyLifecycle(lifecycle,events));
  for(const [k,v] of Object.entries(summary))assert.deepEqual(result[k],v,k);
  return {...result,summary};
}
const [a,b]=roots.map(replay);
for(const k of ['ref','node','browser','cpu','packageHash','summary'])assert.deepEqual(a[k],b[k],k);
assert(Date.parse(a.finished)<=Date.parse(b.started)||Date.parse(b.finished)<=Date.parse(a.started));
const {ref,browser,cpu,node,summary,packageHash}=a;
const sessions=[a,b].map(({run,started,finished,rawSha256,lifecycleSha256,closure,remaining})=>
  ({run,started,finished,rawSha256,lifecycleSha256,closure,remaining}));
console.log(JSON.stringify({ref,baseline,synthetic:true,browser,cpu,node,packageHash,
  digest:hash(JSON.stringify(summary)),sessions,...summary},null,2));
