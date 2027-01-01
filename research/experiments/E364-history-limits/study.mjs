import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {report as reproduce} from '../E361-six-games/effects.mjs';
import {report,parity} from './metrics.mjs';
import {decodeScores,pairedRuns,validate,coverageHeader} from './proof.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(os.availableParallelism(),1);
const study='research/experiments/E364-history-limits';
const parent='research/experiments/E361-six-games';
const ledger='research/datasets/D017-longer-history';
const original='research/experiments/E315-moves-recognition';
const folder='research/runs/E361/'+stage;
const dest='research/runs/E364/'+stage;
const {data}=await permission('train');
assert.equal(data.receipt.purpose,'train');
const receipt=hash(json(data.receipt));
const files=(dir,paths)=>paths.map(k=>dir+'/'+k);
const code=await fingerprints([...files(study,['plan.md','proof.mjs','limits.mjs','metrics.mjs','study.mjs',
  'study.test.mjs','replay.ps1']),...files(parent,['train.json','train-replay.json','train-results.json']),
  'research/experiments/E284-high-ratings/source.mjs','research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E282-rating-models/compact.mjs','research/experiments/E281-paired-accuracy/panel.mjs']);
await locked(code,revision);
const main=await read(parent+'/train.json'),replay=await read(parent+'/train-replay.json');
pairedRuns(main,replay,receipt);
await locked(main.code,main.revision);
await locked(main.code,revision);
const run=stage==='main'?main:replay;
const evidence=await read(parent+'/train-results.json');
assert.equal(hash(json(evidence)),run.result);
assert.deepEqual(await read(folder+'/run.json'),run);
assert.equal(hash(await readFile(folder+'/receipt.json')),receipt);
assert.equal(hash(await readFile(folder+'/results.json')),run.result);
const timing=await read(folder+'/timing.json');
assert.equal(timing.stage,stage);
assert(timing.durationMs>0&&timing.durationMs<7200000&&timing.peakKiB>0);
const manifest=await read(ledger+'/manifest.json');
assert.equal(manifest.id,'D017');assert.equal(manifest.role,'development');
assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
assert.equal(run.dataset,hash(json(manifest)));
assert.equal(run.artifacts[ledger+'/development.json.gz'],manifest.file.sha256);
const old=await read(ledger+'/first3-scores.json');
const recent=await read(parent+'/last3-scores.json');
const verification=await read(parent+'/last3-verification.json');
assert.equal(verification.inventory,hash(json(recent)));
assert.equal(verification.id,recent.id);
assert.deepEqual(verification.files,recent.files);
assert.equal(recent.binding.firstInventory,hash(json(old)));
assert.equal(recent.binding.fullMembership,run.membership);
assert.equal(recent.binding.firstMembership,run.firstMembership);
for(const [r,dir,name,collection,members] of [[old,ledger,'first3',run.firstCollection,run.firstMembership],
  [recent,parent,'last3',run.lastCollection,run.lastMembership]]){
  assert.equal(r.stage,name);
  assert.equal(collection,digest(r.binding));
  assert.equal(collection,r.id);
  assert.equal(r.binding.membership,members);assert.equal(r.binding.dataset,run.dataset);
  assert.equal(r.binding.receipt,manifest.receipt);
  assert.deepEqual(r.binding.protocols.nodes19,run.engine);
  const path=dir+'/'+name+'-nodes19.json.gz';
  assert.equal(run.artifacts[path],r.files[path].sha256);
}
for(const dir of [original,'research/experiments/E283-performance-review','research/experiments/E284-high-ratings']){
  const fit=await read(dir+'/train.json');
  assert.equal(run.artifacts[dir+'/models.json.gz'],fit.model.sha256);
  assert.equal(fit.receipt,receipt);
  if(dir===original){
    assert.equal(fit.revision,run.prior);
    assert.equal(fit.membership,run.firstMembership);
  }
}
const scores=decodeScores(await readFile(folder+'/scores.json.gz'),run.scoreCache,run.proof.scores);
validate(scores,run);
console.log('Verified E361 cached scores',run.proof.scores);
const coverage=coverageHeader(old.stats.nodes19,verification.stats);
assert.deepEqual(coverage,evidence.coverage);
const previous={coverage,...reproduce(scores)};
assert.equal(hash(json(previous)),run.result);
console.log('Reproduced E361',run.result);
const results=report(scores);
parity(results,previous);
assert.equal(digest(scores),run.proof.scores);
assert.equal(results.conclusion.shortfall,18);
await locked(code,revision);
await locked(main.code,revision);
const raw=json(results);
assert(Buffer.byteLength(raw)<16*2**20);
const record={stage,task:'train',revision,code,workers:1,role:'exposed D017 development, no fit',
  command:'node --max-old-space-size=4096 '+study+'/study.mjs '+stage+' '+revision,
  receipt,parent:run.revision,source:run.result,proof:run.proof,scoreCache:run.scoreCache,
  dataset:run.dataset,membership:run.membership,firstCollection:run.firstCollection,
  lastCollection:run.lastCollection,engine:run.engine,seed:297,bootstrap:20000,
  node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model,
  result:hash(raw),durationMs:Date.now()-start};
assert(record.durationMs<1800000);
await mkdir(dest,{recursive:true});
for(const [name,value] of Object.entries({receipt:data.receipt,results,run:record})){
  await writeFile(dest+'/'+name+'.json',json(value),{flag:'wx'});
}
console.log(dest,record.result,record.durationMs);
