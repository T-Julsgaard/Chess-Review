import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';

const [phase,revision,expected,a,b,amendment]=process.argv.slice(2);
assert.equal(revision,'c4c1b959b6c408bb34618f09d3e18a791677d013');
assert.equal(expected,'d343cc3b4b1549757ea0f787dfc7d70fe8180e304a751a94a4eb9da31ea3d062');
assert.match(amendment,/^[0-9a-f]{40}$/);
assert(['register','run'].includes(phase));
assert.match(revision,/^[0-9a-f]{40}$/);
assert.match(expected,/^[0-9a-f]{64}$/);

async function verify(dir,stage){
  const read=async(name,digest)=>{
    const bytes=await readFile(dir+'/'+name+'.json');
    if(digest!==undefined)assert.equal(hash(bytes),digest,name);
    return JSON.parse(bytes);
  };
  const compressed=async(name,p)=>{
    const bytes=await readFile(dir+'/'+name+'.json.gz');
    assert.equal(bytes.length,p.bytes);
    assert.equal(hash(bytes),p.sha256);
    assert.equal(hash(gunzipSync(bytes)),p.uncompressedSha256);
  };
  const {proof,summary,...registered}=await read('registration',expected);
  assert.equal(registered.revision,revision);
  assert.equal(registered.workers,4);
  await read('code',registered.code);
  await read('receipt',registered.provenance.receipt);
  await compressed('cases',proof);
  const study='research/experiments/E351-july-awards';
  const registration=await read('registration-run');
  const command='node --max-old-space-size=6144 '+study+'/study.mjs ';
  assert.equal(registration.revision,revision);
  assert.equal(registration.stage,stage);
  assert.equal(registration.registration,expected);
  assert.equal(registration.command,command+'register '+stage+' '+revision);
  if(phase==='register')return;
  const binding=await read('binding');
  assert.equal(binding.stage,stage);
  assert.equal(binding.registration,expected);
  const record=await read('run');
  for(const [k,v] of Object.entries({...registered,...binding}))assert.deepEqual(record[k],v,k);
  assert.equal(record.receipt,registered.provenance.receipt);
  assert.equal(record.amendment,amendment);
  assert.deepEqual(record.operationMs,{options:15000,recovery:15000,verification:60000});
  await read('extension',record.extension);
  assert.equal(record.command,'node --max-old-space-size=6144 research/experiments/E365-extended-verification/study.mjs '+stage+' '+amendment);
  assert.equal((await read('timing')).stage,stage);
  const result=await read('results',record.result);
  const work=await read('cost',record.cost);
  assert.equal(record.screen,hash(json(result.preliminary)));
  assert.equal(record.final,hash(json(result.final)));
  assert.equal(result.final.groups.all.decisions,summary.selected);
  assert.equal(work.cost.wide.gameCount,summary.games);
  assert.equal(work.cost.wide.baseline,summary.baseline);
  await compressed('deeper',record.depthProof);
  await compressed('observations',record.appProof);
  return Object.fromEntries(Object.entries(record).filter(([k])=>k!=='stage'&&k!=='command'));
}
assert.deepEqual(await verify(a,'main'),await verify(b,'replay'));
