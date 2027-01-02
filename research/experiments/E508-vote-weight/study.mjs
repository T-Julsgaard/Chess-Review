import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {forecasts as score,prepare} from '../E503-first-step-safety/safety.mjs';
import {report} from './weight.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {checkPair} from '../E378-grid-bound/study.mjs';
import {nested} from '../E493-step-benefit/steps.mjs';
import {fit} from '../E497-joint-steps/joint.mjs';
import {learn} from '../E499-band-cost/cost.mjs';
import {forecasts} from '../E501-fixed-action/compare.mjs';

const self='research/experiments/E508-vote-weight';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const own=['study.mjs','plan.md','weight.mjs','study.test.mjs','replay.ps1'].map(f=>self+'/'+f);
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
  const older=['','-replay','-results'].map(s=>'research/experiments/E503-first-step-safety/train'+s+'.json');
  const checked=await fingerprints(older);
  await locked(checked,revision);
  const baseline=await read(older[0]);
  checkPair(baseline,await read(older[1]),receipt,'train',checked[older[2]]);
  assert.equal(baseline.original,source.result);
  assert.equal(baseline.revision,'9546a292ebc8bcdbafdd0f5a1d9266d86611e0e5');
  for(const key of ['dataset','membership','collection','features','cache','decisionCache'])
    assert.deepEqual(baseline[key],source[key]);
  await locked(baseline.code,baseline.revision);
  const family=['','-replay','-results'].map(s=>'research/experiments/E504-monotone-safety/train'+s+'.json');
  const hashes=await fingerprints(family);
  await locked(hashes,revision);
  const grouping=await read(family[0]);
  checkPair(grouping,await read(family[1]),receipt,'train',hashes[family[2]]);
  assert.equal(grouping.original,baseline.result);
  assert.equal(grouping.revision,'b799aa83512d19fe566849ed24bf77f7f79adc1e');
  await locked(grouping.code,grouping.revision);
  const level=['','-replay','-results'].map(s=>'research/experiments/E505-depth-capacity/train'+s+'.json');
  const extraHashes=await fingerprints(level);
  await locked(extraHashes,revision);
  const ceiling=await read(level[0]);
  checkPair(ceiling,await read(level[1]),receipt,'train',extraHashes[level[2]]);
  assert.equal(ceiling.original,grouping.result);
  assert.equal(ceiling.revision,'2f1485368a4f7b721c0a8b029cd96a86a0c58c8f');
  await locked(ceiling.code,ceiling.revision);
  const sourceFiles=['','-replay','-results'].map(s=>'research/experiments/E506-group-sparsity/train'+s+'.json');
  const sourceHashes=await fingerprints(sourceFiles);
  await locked(sourceHashes,revision);
  const comparison=await read(sourceFiles[0]);
  checkPair(comparison,await read(sourceFiles[1]),receipt,'train',sourceHashes[sourceFiles[2]]);
  assert.equal(comparison.original,ceiling.result);
  assert.equal(comparison.revision,'31de6fdb04bc56dfd9180eb58781d039788f705a');
  await locked(comparison.code,comparison.revision);
  const voteFiles=['','-replay','-results'].map(s=>'research/experiments/E507-held-ordering/train'+s+'.json');
  const voteHashes=await fingerprints(voteFiles);
  await locked(voteHashes,revision);
  const study=await read(voteFiles[0]);
  checkPair(study,await read(voteFiles[1]),receipt,'train',voteHashes[voteFiles[2]]);
  assert.equal(study.original,comparison.result);
  assert.equal(study.revision,'c8f0c61ab0907664bbf7dce62337c6069191f3e0');
  await locked(study.code,study.revision);
  const code={...study.code,...await fingerprints(own)};
  Object.assign(records,source.records);
  assert.deepEqual(baseline.records,records);
  Object.assign(records,checked);
  assert.deepEqual(grouping.records,records);
  Object.assign(records,hashes);
  assert.deepEqual(ceiling.records,records);
  Object.assign(records,extraHashes);
  assert.deepEqual(comparison.records,records);
  Object.assign(records,sourceHashes);
  assert.deepEqual(study.records,records);
  Object.assign(records,voteHashes);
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
  const features=await decoded(process.env.E508_CACHE,source.cache,'E501/held.json.gz');
  const archive=await decoded(process.env.E508_DECISIONS,source.decisionCache,'E489/held.json.gz');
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
  const {out:prob,proof:trained}=score(features,archive,predictions);
  const previous=await read(older[2]);
  assert.deepEqual(trained,previous.proof);
  assert.equal(digest(prob),previous.forecasts);
  const cases={};
  for(const key of ['plain','pace']){
    const {enriched,counts}=prepare(prob[key],predictions[key],key);
    assert.deepEqual(counts,previous.analysis[key].counts);
    cases[key]=enriched.map((t,i)=>({...t,pred:predictions[key][i].pred}));
  }
  phase='vote weight';
  const direction=await read('research/experiments/E415-direction-costs/train-results.json');
  assert.equal(hash(json(direction)),records['research/experiments/E415-direction-costs/train-results.json']);
  const results=report(cases,previous,features,archive,await read(family[2]),direction,await read(level[2]),await read(sourceFiles[2]),await read(voteFiles[2]));
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June vote weight',original:study.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:source.cache,decisionCache:source.decisionCache,features:source.features,priorProof:source.priorProof,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:{bootstrap:501,shuffle:506,split:507,clusters:507},result,durationMs};
  const out='research/runs/E508/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E508 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
