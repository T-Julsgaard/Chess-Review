import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {report} from './evidence.mjs';
import {report as previous425} from '../E425-score-conflicts/conflict.mjs';
import {report as stages} from '../E424-lift-stages/stages.mjs';
import {report as evaluate} from '../E423-joint-restoration/evaluate.mjs';
import {report as previous} from '../E418-switch-benefit/score.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {checkPair,fitOnly} from '../E378-grid-bound/study.mjs';
import {admit} from '../E416-four-forecasts/admit.mjs';

const self='research/experiments/E426-raw-evidence';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const own=['study.mjs','plan.md','evidence.mjs','study.test.mjs','replay.ps1'].map(f=>self+'/'+f);
  const parent='research/experiments/E418-switch-benefit';
  own.push('research/experiments/E416-four-forecasts/admit.mjs');
  const {rows,prior,data,code,records,receipt,source}=await admit(revision,own,process.env.E426_CACHE);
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
  const bytesIn=await readFile(process.env.E426_DECISIONS);
  assert.equal(bytesIn.length,baseline.cache.bytes);
  const held=JSON.parse(verifyArtifact(bytesIn,baseline.cache,'E418/held.json.gz'));
  assert.equal(digest(held),baseline.features);
  assert.deepEqual(held.map(({decision,...raw})=>{assert(decision);return raw;}),rows);
  const {proof}=await read(paths[2]);
  assert.equal(digest(proof),baseline.fitProof);
  const original=previous(held,prior,proof);
  assert.equal(hash(json(original)),baseline.result);
  phase='joint admission';
  const study='research/experiments/E423-joint-restoration',june='research/experiments/E325-population-histories';
  const files=(dir,task)=>['','-replay','-results'].map(s=>dir+'/'+task+s+'.json');
  const js=files(study,'train'),fs=files(june,'features');
  Object.assign(records,await fingerprints([...js,...fs]));
  await locked(records,revision);
  const joint=await read(js[0]),feats=await read(fs[0]);
  checkPair(joint,await read(js[1]),receipt,'train',records[js[2]]);
  checkPair(feats,await read(fs[1]),receipt,'features',records[fs[2]]);
  await locked(joint.code,joint.revision);
  for(const key of ['dataset','membership','collection']){
    assert.equal(source[key],joint[key]);
    assert.equal(source[key],feats[key]);
  }
  assert.equal(joint.original,baseline.result);
  for(const p of paths)assert.equal(joint.records[p],records[p]);
  for(const p of Object.keys(baseline.code))assert.equal(joint.code[p],baseline.code[p]);
  Object.assign(code,joint.code);
  await locked(code,revision);
  const bytesLift=await readFile(process.env.E426_LIFTS);
  assert.equal(bytesLift.length,joint.cache.bytes);
  const scored=JSON.parse(verifyArtifact(bytesLift,joint.cache,'E423/held.json.gz'));
  assert.equal(digest(scored),joint.features);
  assert.deepEqual(scored.map(({lifts,...rest})=>{assert(lifts);return rest;}),held);
  const evidence=(await read(js[2])).proof;
  assert.equal(digest(evidence),joint.fitProof);
  const reference=evaluate(scored,original,evidence);
  assert.equal(hash(json(reference)),joint.result);
  phase='three direct estimates';
  const file=june+'/features.json.gz';
  assert.equal(joint.artifacts[file],feats.features.sha256);
  const archive=JSON.parse(verifyArtifact(await readFile(file),feats.features,file));
  assert(archive.rows.every((r,i)=>r.role===(i<10445?'fit':'cal')));
  archive.rows=fitOnly(archive.rows);
  const {unpack}=await import('../E325-population-histories/inputs.mjs');
  const third=unpack(archive,true).map(r=>({start:r.y,y:r.gameY[2],sample:r.sample,B:r.direct,S:r.x.single[2].shipped}));
  assert.equal(digest(third),joint.priorProof.outputs);
  const general=third.filter(r=>r.sample==='general');
  assert.equal(general.length,10000);
  const joined=scored.map((r,j)=>{
    const g=general[j];
    assert.equal(g.y,r.y);
    assert.equal(g.B.reduce((s,v)=>s+v,0)/3,r.B);
    return {...r,median:g.B.slice().sort((a,b)=>a-b)[1]};
  });
  phase='stage verification';
  const earlier=files('research/experiments/E424-lift-stages','train');
  Object.assign(records,await fingerprints(earlier));
  await locked(records,revision);
  const check=await read(earlier[0]);
  checkPair(check,await read(earlier[1]),receipt,'train',records[earlier[2]]);
  await locked(check.code,check.revision);
  for(const key of ['dataset','membership','collection'])assert.equal(source[key],check[key]);
  assert.equal(check.original,joint.result);
  assert.equal(check.joined,digest(joined));
  Object.assign(code,check.code);
  await locked(code,revision);
  assert.equal(hash(json(stages(joined,original,reference))),check.result);
  phase='matched scores';
  const prior425=files('research/experiments/E425-score-conflicts','train');
  Object.assign(records,await fingerprints(prior425));
  await locked(records,revision);
  const run425=await read(prior425[0]);
  checkPair(run425,await read(prior425[1]),receipt,'train',records[prior425[2]]);
  await locked(run425.code,run425.revision);
  for(const key of ['dataset','membership','collection'])assert.equal(source[key],run425[key]);
  assert.equal(run425.joined,digest(joined));
  Object.assign(code,run425.code);
  await locked(code,revision);
  assert.equal(hash(json(previous425(joined,original))),run425.result);
  phase='paired residuals';
  const results=report(joined,original);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June within-display evidence',original:run425.result,lifts:joint.cache,artifacts:{[file]:feats.features.sha256},joined:digest(joined),
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:baseline.cache,sourceCache:source.cache,features:baseline.features,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:joint.seed,result,durationMs};
  const out='research/runs/E426/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E426 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
