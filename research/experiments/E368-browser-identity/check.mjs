import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {baseline,hash,sources} from './source.mjs';
import {verify} from './oracle.mjs';

const roots=process.argv.slice(2).map(s=>s.replaceAll('\\','/'));
assert.equal(roots.length,2,'Provide two fresh run directories');
assert.notEqual(roots[0].toLowerCase(),roots[1].toLowerCase());

async function replay(root) {
  assert.match(root,/^research\/runs\/E368\/run-[A-Za-z0-9_-]+$/);
  const bytes=name=>readFileSync(root+'/'+name);
  const plan=JSON.parse(bytes('plan.json')),result=JSON.parse(bytes('result.json'));
  for(const [k,v] of Object.entries(plan)) assert.deepEqual(result[k],v,k);
  assert.equal(result.run,root);
  assert.equal(result.baseline,baseline);
  assert.equal(result.logicalCPUs,1);
  assert.match(result.browser,/^Chrome\/\d+\./);
  assert(Date.parse(result.finished)>Date.parse(result.started));
  const {hashes,packageHashes}=sources(result.ref);
  assert.deepEqual(result.hashes,hashes);
  assert.deepEqual(result.packageHashes,packageHashes);
  const raw=bytes('events.ndjson'),lifecycle=bytes('lifecycle.json');
  assert.equal(hash(raw),result.rawSha256);
  assert.equal(hash(lifecycle),result.lifecycleSha256);
  const events=raw.toString('utf8').trimEnd().split('\n').map(l=>JSON.parse(l));
  const {rows,workers,names}=await verify(events,JSON.parse(lifecycle));
  assert.deepEqual(rows,result.rows);
  assert.deepEqual(names,result.names);
  assert.equal(workers,result.workers);
  const stable=events.map(row=>{
    const event={...row};
    delete event.elapsed;
    return event;
  });
  return {...result,stable:hash(JSON.stringify(stable))};
}
const a=await replay(roots[0]);
const b=await replay(roots[1]);
for (const k of ['ref','node','browser','cpu','stable','workers']) assert.equal(a[k],b[k],k);
assert.notEqual(a.rawSha256,b.rawSha256);
assert.notEqual(a.lifecycleSha256,b.lifecycleSha256);
assert(Date.parse(a.finished)<=Date.parse(b.started)||Date.parse(b.finished)<=Date.parse(a.started));
const sessions=[a,b].map(({run,started,finished,rawSha256,lifecycleSha256,workers})=>
  ({run,started,finished,rawSha256,lifecycleSha256,workers}));
console.log(JSON.stringify({ref:a.ref,baseline,queue:'synthetic',handshake:a.names,browser:a.browser,cpu:a.cpu,stable:a.stable,
  sessions,rowsPerProfile:a.rows},null,2));
