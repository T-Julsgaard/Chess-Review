import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {report} from './repair.mjs';
import {audit} from '../E421-underestimate-risk/audit.mjs';
import {report as previous} from '../E418-switch-benefit/score.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {checkPair} from '../E378-grid-bound/study.mjs';
import {admit} from '../E416-four-forecasts/admit.mjs';

const self='research/experiments/E422-upward-repairs';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const own=['study.mjs','plan.md','repair.mjs','study.test.mjs','replay.ps1'].map(f=>self+'/'+f);
  const parent='research/experiments/E418-switch-benefit';
  own.push('research/experiments/E416-four-forecasts/admit.mjs');
  const {rows,prior,data,code,records,receipt,source}=await admit(revision,own,process.env.E422_CACHE);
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
  const bytesIn=await readFile(process.env.E422_DECISIONS);
  assert.equal(bytesIn.length,baseline.cache.bytes);
  const held=JSON.parse(verifyArtifact(bytesIn,baseline.cache,'E418/held.json.gz'));
  assert.equal(digest(held),baseline.features);
  assert.deepEqual(held.map(({decision,...raw})=>{assert(decision);return raw;}),rows);
  const {proof}=await read(paths[2]);
  assert.equal(digest(proof),baseline.fitProof);
  const original=previous(held,prior,proof);
  assert.equal(hash(json(original)),baseline.result);
  phase='risk admission';
  const study='research/experiments/E421-underestimate-risk';
  const files=['','-replay','-results'].map(s=>study+'/train'+s+'.json');
  Object.assign(records,await fingerprints(files));
  await locked(records,revision);
  const risk=await read(files[0]);
  checkPair(risk,await read(files[1]),receipt,'train',records[files[2]]);
  await locked(risk.code,risk.revision);
  for(const key of ['dataset','membership','collection'])assert.equal(source[key],risk[key]);
  assert.equal(risk.original,baseline.result);
  for(const p of paths)assert.equal(risk.records[p],records[p]);
  for(const p of Object.keys(baseline.code))assert.equal(risk.code[p],baseline.code[p]);
  Object.assign(code,risk.code);
  await locked(code,revision);
  const bytesRisk=await readFile(process.env.E422_RISK);
  assert.equal(bytesRisk.length,risk.cache.bytes);
  const scored=JSON.parse(verifyArtifact(bytesRisk,risk.cache,'E421/held.json.gz'));
  assert.equal(digest(scored),risk.features);
  assert.deepEqual(scored.map(({risk,...rest})=>{assert(risk);return rest;}),held);
  const evidence=(await read(files[2])).proof;
  assert.equal(digest(evidence),risk.fitProof);
  assert.equal(hash(json(audit(scored,prior,evidence))),risk.result);
  phase='upward bounds and thresholds';
  const results=report(scored,original);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June upward repairs',original:baseline.result,risk:risk.result,riskCache:risk.cache,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:baseline.cache,sourceCache:source.cache,features:baseline.features,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:risk.seed,result,durationMs};
  const out='research/runs/E422/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E422 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
