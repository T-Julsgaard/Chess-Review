import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {report} from './safety.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {checkPair} from '../E378-grid-bound/study.mjs';
import {nested} from '../E493-step-benefit/steps.mjs';
import {fit} from '../E497-joint-steps/joint.mjs';
import {learn} from '../E499-band-cost/cost.mjs';
import {forecasts} from '../E501-fixed-action/compare.mjs';

const self='research/experiments/E503-first-step-safety';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const own=['study.mjs','plan.md','safety.mjs','study.test.mjs','replay.ps1'].map(f=>self+'/'+f);
  const {data,verifyArtifact}=await permission('train');
  const receipt=hash(json(data.receipt));
  assert.equal(data.receipt.purpose,'train');
  const parent='research/experiments/E501-fixed-action';
  const paths=['','-replay','-results'].map(s=>parent+'/train'+s+'.json');
  const records=await fingerprints(paths);
  await locked(records,revision);
  const source=await read(paths[0]);
  checkPair(source,await read(paths[1]),receipt,'train',records[paths[2]]);
  assert.equal(source.revision,'a773ec9f961fdfbe497894b6cda1b18d9c2ad23e');
  await locked(source.code,source.revision);
  await locked(source.records,source.revision);
  const code={...source.code,...await fingerprints(own)};
  Object.assign(records,source.records);
  await locked(code,revision);await locked(records,revision);
  const expected=await read(paths[2]);
  assert.equal(expected.input,source.features);
  phase='admit features and nested estimates';
  const decoded=async(path,key,label)=>{
    const bytes=await readFile(path);
    assert.equal(bytes.length,key.bytes);
    const parsed=JSON.parse(verifyArtifact(bytes,key,label));
    assert.equal(digest(parsed),key.uncompressedSha256);
    return parsed;
  };
  const features=await decoded(process.env.E503_CACHE,source.cache,'E501/held.json.gz');
  const archive=await decoded(process.env.E503_DECISIONS,source.decisionCache,'E489/held.json.gz');
  assert.equal(features.length,10000);
  assert.equal(digest(features),expected.input);
  assert.deepEqual(source.decisionCache,(await read('research/experiments/E489-training-stability/train.json')).cache);
  phase='reproduce decisions';
  const steps=nested(archive),joint=fit(archive,steps.out),cost=learn(archive,joint.out);
  for(const [name,v] of [['research/experiments/E493-step-benefit',steps],['research/experiments/E497-joint-steps',joint],['research/experiments/E499-band-cost',cost]]){
    const file=name+'/train-results.json';
    const result=await read(file);
    if(v===cost)assert.equal(source.original,records[file]);
    assert.deepEqual(v.proof,result.proof);
    assert.equal(digest(v.out),result.forecasts);
  }
  const {out:predictions,proof}=forecasts(features,archive,cost.out,'down');
  assert.deepEqual(proof,expected.scores.down.proof);
  assert.equal(digest(predictions),expected.scores.down.predictions);
  phase='first-step safety';
  const results=report(features,archive,predictions,expected.scores.down);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June first-step safety',original:source.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:source.cache,decisionCache:source.decisionCache,features:source.features,priorProof:source.priorProof,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:{bootstrap:501},result,durationMs};
  const out='research/runs/E503/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E503 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
