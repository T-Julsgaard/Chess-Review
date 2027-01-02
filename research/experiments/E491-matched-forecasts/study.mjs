import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {report as benchmark} from '../E490-supported-reductions/support.mjs';
import {report} from './random.mjs';
import {report as stability} from '../E489-training-stability/stability.mjs';
import {report as previous} from '../E418-switch-benefit/score.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {checkPair} from '../E378-grid-bound/study.mjs';
import {admit} from '../E416-four-forecasts/admit.mjs';

const self='research/experiments/E491-matched-forecasts';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const own=['study.mjs','plan.md','random.mjs','study.test.mjs','replay.ps1'].map(f=>self+'/'+f);
  const parent='research/experiments/E418-switch-benefit';
  own.push('research/experiments/E416-four-forecasts/admit.mjs');
  const {rows,prior,data,code,records,receipt,source}=await admit(revision,own,process.env.E491_CACHE);
  phase='check agreement';
  const paths=['','-replay','-results'].map(s=>parent+'/train'+s+'.json');
  Object.assign(records,await fingerprints(paths));
  const baseline=await read(paths[0]);
  checkPair(baseline,await read(paths[1]),receipt,'train',records[paths[2]]);
  await locked(baseline.code,baseline.revision);
  for(const key of ['dataset','membership','collection'])assert.equal(source[key],baseline[key]);
  for(const p of Object.keys(source.code))assert.equal(baseline.code[p],source.code[p]);
  for(const p of Object.keys(records).filter(p=>p.includes('/E415-')))assert.equal(baseline.records[p],records[p]);
  Object.assign(code,baseline.code);
  await locked(code,revision);
  const {verifyArtifact}=await permission('train');
  const newPaths=paths.map(p=>p.replace('E418-switch-benefit','E489-training-stability'));
  Object.assign(records,await fingerprints(newPaths));
  const next=await read(newPaths[0]);
  checkPair(next,await read(newPaths[1]),receipt,'train',records[newPaths[2]]);
  await locked(next.code,next.revision);
  for(const key of ['dataset','membership','collection'])assert.equal(source[key],next[key]);
  for(const p of Object.keys(baseline.code))assert.equal(baseline.code[p],next.code[p]);
  for(const p of paths)assert.equal(next.records[p],records[p]);
  Object.assign(code,next.code);
  await locked(code,revision);
  assert.equal(next.original,baseline.result);
  assert.equal(next.priorProof.outputs,baseline.priorProof.outputs);
  const bytesIn=await readFile(process.env.E491_DECISIONS);
  assert.equal(bytesIn.length,next.cache.bytes);
  const archive=JSON.parse(verifyArtifact(bytesIn,next.cache,'E489/held.json.gz'));
  assert.equal(digest(archive),next.features);
  const {held,clock,deletions}=archive;
  assert.equal(clock.length,rows.length);
  assert(clock.every(v=>typeof v==='boolean'));
  assert.equal(digest(held),baseline.features);
  assert.deepEqual(held.map(({decision,...raw})=>{assert(decision);return raw;}),rows);
  const {proof}=await read(paths[2]);
  assert.equal(digest(proof),baseline.fitProof);
  const original=previous(held,prior,proof);
  assert.equal(hash(json(original)),baseline.result);
  const audit=await read(newPaths[2]);
  assert.equal(audit.input,next.features);
  assert.equal(digest(audit.proof),next.fitProof);
  const prepared=clock.map(timing=>({timing}));
  const reproduced={input:next.features,proof:audit.proof,...stability(prepared,held,deletions,prior,original)};
  assert.equal(hash(json(reproduced)),next.result);
  phase='evaluate supported reductions';
  const previousPaths=paths.map(p=>p.replace('E418-switch-benefit','E490-supported-reductions'));
  Object.assign(records,await fingerprints(previousPaths));
  const ref=await read(previousPaths[0]);
  checkPair(ref,await read(previousPaths[1]),receipt,'train',records[previousPaths[2]]);
  await locked(ref.code,ref.revision);
  assert.equal(ref.original,next.result);
  assert.equal(ref.features,next.features);
  assert.deepEqual(ref.cache,next.cache);
  assert.deepEqual(ref.sourceCache,source.cache);
  for(const k of ['dataset','membership','collection'])assert.equal(source[k],ref[k]);
  for(const p of Object.keys(ref.records))assert.equal(ref.records[p],records[p]);
  for(const p of Object.keys(next.code))assert.equal(ref.code[p],next.code[p]);
  Object.assign(code,ref.code);
  await locked(code,revision);
  const base=benchmark(archive,prior,reproduced);
  assert.equal(hash(json(base)),ref.result);
  phase='random assignment';
  const results=report(archive,base);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June matched forecasts',original:ref.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:next.cache,sourceCache:source.cache,features:next.features,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:{shuffle:491,matched:489,bootstrap:322},result,durationMs};
  const out='research/runs/E491/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E491 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
