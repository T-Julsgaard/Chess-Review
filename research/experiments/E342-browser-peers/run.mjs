// Guarded Windows-only launcher. Execute only through the pinned replay.ps1 export.
import {availableParallelism,cpus} from 'node:os';
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {hash,json,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {allowed,artifacts} from './binding.mjs';
import {study,baseFiles,peerFiles,resources,packagePair} from './bundle.mjs';
import {collect} from './launch.mjs';
import {inspect} from './checks.mjs';
import {sources} from './sources.mjs';

const [stage,browser,revision,...extra]=process.argv.slice(2);
assert.ok(['main','replay'].includes(stage) && ['chrome','firefox'].includes(browser) && !extra.length);
assert.match(revision,/^[0-9a-f]{40}$/);
const cwd=process.cwd(), started=new Date().toISOString();
assert.match(cwd.replaceAll('\\','/'),new RegExp('/research/runs/E342/'+stage+'-'+browser+'-[a-f0-9]{32}$'));
assert.equal(availableParallelism(),1);
const code=await fingerprints(sources);
committed(code,revision);
const {data,verifyArtifact}=await permission('train');
assert.equal(data.receipt.purpose,'train');
const out=join(cwd,'artifacts'),app=join(cwd,'isolated-app');
await mkdir(out);
let retained=0;
async function save(name,value) {
  const text=json(value);
  retained+=Buffer.byteLength(text);
  assert.ok(retained<=1024*1024,'Output limit exceeded');
  await writeFile(join(out,name+'.json'),text,{flag:'wx'});
  return hash(text);
}
const receipt=await save('receipt',data.receipt);
const inputs={};
function bytes(path) {
  assert.ok(allowed.includes(path));
  const content=execFileSync('git',['show',revision+':'+path],{maxBuffer:130*1024*1024,windowsHide:true});
  inputs[path]=hash(content);
  return content;
}
const fitted=await artifacts({bytes,committed,code,receipt:data.receipt,verifyArtifact});
assert.equal(Object.keys(inputs).length,allowed.length);
console.log('E339 training and payload identities confirmed');
const prepared={};
for(const name of [...baseFiles,...peerFiles]) {
  const text=(await readFile(name,'utf8')).replaceAll('\r\n','\n');
  assert.equal(hash(text),code[name],name);
  prepared[name]=Buffer.from(text);
}
const {cmd}=await import('web-ext');
const {base,added}=resources(browser,fitted,name=>prepared[name]);
const inventory=Object.fromEntries(Object.entries({...base,...added}).map(([name,value])=>[name,hash(value)]));
const packaging=await packagePair({app,out,base,added,build:options=>cmd.build(options)});
const packages=await save('packages',{inventory,packaging});
console.log('Verified package deltas',packaging.delta);
const observations=await collect({browser,app,out,run:options=>cmd.run(options)});
const raw=await save('observations',observations);
const {stable,...performance}=inspect(observations,browser,fitted.expected);
const result=await save('results',{browser,verified:fitted.verified,content:fitted.content,
  inventory,delta:packaging.delta,...stable});
const cost=await save('cost',performance);
assert.deepEqual(await fingerprints(sources),code);
const lock=JSON.parse(await readFile('package-lock.json','utf8'));
await save('run',{revision,browser,stage,started,finished:new Date().toISOString(),
  role:'training-reference extension delivery only',engine:'none',workers:1,seed:null,
  command:'node --max-old-space-size=6144 '+study+'/run.mjs '+stage+' '+browser+' '+revision,
  node:process.version,platform:process.platform,cpu:cpus()[0].model,logicalCPUs:availableParallelism(),
  webExtLocked:lock.packages['node_modules/web-ext'].version,identity:observations[1].identity,
  receipt,inputs,code,packages,raw,result,cost,targets:performance.targets});
console.log(out,'result',result,'cold',performance.cold,'warm targets met',performance.targets);
