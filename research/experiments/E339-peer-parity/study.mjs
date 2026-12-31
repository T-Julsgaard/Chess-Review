// Guarded training-only entry point. Use replay.ps1 to prepare a pinned export.
import {availableParallelism,cpus} from 'node:os';
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {encodeReference,sha256,readReference} from '../E337-peer-runtime/reference.mjs';
import {bind,proofPaths,modelPaths,shipped,openFits,dependencies} from './binding.mjs';
import {compareFits,completed,verifyColumns,verifyViews} from './checks.mjs';
import {cost,budget,sizeReport} from './cost.mjs';
import {sources,study} from './sources.mjs';

const [stage,revision,...rest]=process.argv.slice(2);
assert.ok(['main','replay'].includes(stage) && !rest.length);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(availableParallelism(),1,'One logical CPU required');
const code=await fingerprints(sources);
committed(code,revision);
const {data,verifyArtifact}=await permission('train');
assert.equal(data.receipt.purpose,'train');
const out='research/runs/E339/'+stage+'-'+Date.now();
await mkdir(out,{recursive:true});
let retained=0;
async function save(name,value) {
  const text=json(value);
  retained+=Buffer.byteLength(text);
  assert.ok(retained<=1024*1024,'Output limit exceeded');
  await writeFile(out+'/'+name+'.json',text,{flag:'wx'});
  return hash(text);
}
const receipt=await save('receipt',data.receipt);
const allowed=new Set([...Object.values(proofPaths),...Object.values(modelPaths),shipped]);
const inputs={};
function archived(path) {
  assert.ok(allowed.has(path));
  const bytes=execFileSync('git',['show',revision+':'+path],{maxBuffer:130*1024*1024,windowsHide:true});
  inputs[path]=hash(bytes);
  return bytes;
}
const matched={...code};
const records=Object.fromEntries(Object.entries(proofPaths).map(([name,path])=>{
  const contents=archived(path).toString('utf8').replaceAll('\r\n','\n');
  matched[path]=hash(contents);
  return [name,JSON.parse(contents)];
}));
const binding=bind(records,data.receipt,matched);
for(const run of [records.run,records.old]) committed(dependencies(run),run.revision);
const fits=openFits(binding,archived,verifyArtifact);
assert.equal(Object.keys(inputs).length,allowed.size);
const started=performance.now();
const check=()=>budget(started,performance.now());
const payload=encodeReference(fits.reference,fits.models.five);
const packingMs=performance.now()-started;
verifyColumns(payload,fits.reference);
const content=await sha256(payload);
const model=await readReference(new Response(payload),content);
const sizes=sizeReport(payload,fits.reference);
check();
const sweep=performance.now();
const parity=compareFits(fits,model,{step(n){
  check();
  if (n===40) {
    budget(sweep,performance.now(),n);
    console.log('40-rating pilot passed');
  }
  if (n%1000===0) console.log('Integer inputs checked',n);
}});
check();
assert.equal(parity.counts.supportBits,5000);
assert.equal(parity.counts.ratings,5000);
assert.equal(parity.counts.available+parity.counts.unsupported,5000);
const fixtures=completed(fits.calibration);
const views=await verifyViews(fits,payload,content,fixtures);
check();
const timings=await cost({fixtures,calibration:fits.calibration,payload,sha256:content,
  clock:()=>performance.now(),check});
const calculationMs=performance.now()-started;
check();
assert.deepEqual(await fingerprints(sources),code);
const result=await save('results',{parity,views,payloadSha256:content,sizes});
const latency=await save('cost',{packingMs,calculationMs,timings});
const targets=Object.values(timings).every(r=>r.passes);
const meta={stage,revision,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision,
  role:'training-reference parity only',seed:null,workers:1,engine:'no engine run, prior SF19 Lite evidence',
  node:process.version,platform:process.platform,cpu:cpus()[0].model,logicalCPUs:availableParallelism(),
  code,receipt,inputs,binding,collection:records.run.collection,membership:records.run.membership,
  protocols:records.run.protocols,fitRevision:records.run.revision,priorRevision:records.old.revision,
  result,latency,targets};
await save('run',meta);
console.log(out,'deterministic result',result,'cost targets',targets?'met':'missed');
