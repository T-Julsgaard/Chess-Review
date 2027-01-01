import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {availableParallelism,cpus} from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {evidence} from '../E376-grid-coverage/admission.mjs';
import {fitOnly,checkPair} from '../E378-grid-bound/study.mjs';
import {exclude} from './exclude.mjs';
import {predictions} from './repeat.mjs';
import {evaluate} from './audit.mjs';

const exp=n=>'research/experiments/'+n;
const self=exp('E383-repeat-training'),parent=exp('E376-grid-coverage');
const june=exp('E325-population-histories'),direct=exp('E315-moves-recognition'),history=exp('E321-sf19-histories');
const digest=x=>hash(JSON.stringify(x));
let phase='training admission';

async function run(){
  const [stage,revision,...extra]=process.argv.slice(2),start=Date.now();
  assert(['main','replay'].includes(stage)&&!extra.length);
  assert.match(revision,/^[0-9a-f]{40}$/);assert.equal(availableParallelism(),1);
  const own=['study.mjs','plan.md','replay.ps1','boost.mjs','repeat.mjs','audit.mjs','exclude.mjs','repeat.test.mjs'];
  const dependencies=['E380-tail-information/tails.mjs','E380-tail-information/quantile.mjs',
    'E325-population-histories/model.mjs','E325-population-histories/guard.mjs',
    'E322-weighted-histories/weighted.mjs','E322-weighted-histories/model.mjs',
    'E322-weighted-histories/audit.mjs','E285-engine-performance/performance.mjs',
    'E378-grid-bound/study.mjs','E376-grid-coverage/admission.mjs','E376-grid-coverage/grid.mjs',
    'E357-strength-ranges/ranges.mjs','E357-strength-ranges/audit.mjs',
    'E325-population-histories/inputs.mjs','E325-population-histories/source.mjs',
    'E321-sf19-histories/model.mjs','E291-error-direction/base.mjs','E289-beginner-validation/scores.mjs',
    'E284-high-ratings/source.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs',
    'E281-paired-accuracy/panel.mjs'];
  const code=await fingerprints([...own.map(k=>self+'/'+k),...dependencies.map(exp)]);
  await locked(code,revision);
  const {data,verifyArtifact}=await permission('train');
  assert.equal(data.receipt.purpose,'train');
  const receipt=hash(json(data.receipt)),out='research/runs/E383/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  async function save(name,value){
    const text=json(value);
    bytes+=Buffer.byteLength(text);
    assert(bytes<32*1024*1024);
    await writeFile(out+'/'+name+'.json',text,{flag:'wx'});
    return hash(text);
  }
  assert.equal(receipt,await save('receipt',data.receipt));
  phase='prior record locks';
  const proof=(folder,task)=>['','-replay','-results'].map(s=>folder+'/'+task+s+'.json');
  const records=await fingerprints(proof(parent,'train'));
  await locked(records,revision);
  async function paired(folder,task='train'){
    const [main,replay,result]=proof(folder,task);
    const a=await read(main),b=await read(replay);
    checkPair(a,b,receipt,task,records[result]);
    await locked(a.code,a.revision);
    return a;
  }
  const frozen=await paired(parent);
  await locked(frozen.records,frozen.revision);
  await locked(frozen.records,revision);
  Object.assign(records,frozen.records);
  for(const [key,folder] of [['E357','E357-strength-ranges'],['E374','E374-inverted-ranges']]){
    assert.equal(frozen.priorProof[key],records[exp(folder)+'/train-results.json']);
  }
  const features=await paired(june,'features'),b=await paired(direct),h=await paired(history);
  for(const key of ['dataset','membership','collection']){
    assert.equal(frozen[key],features[key]);assert.notEqual(frozen[key],b[key]);assert.notEqual(frozen[key],h[key]);
  }
  assert.equal(frozen.priorProof.E315,b.model.sha256);
  assert.equal(frozen.priorProof.E321,h.model.sha256);
  assert.equal(features.artifacts[direct+'/models.json.gz'],b.model.sha256);
  assert.equal(h.artifacts[direct+'/models.json.gz'],b.model.sha256);
  assert.equal(h.priorCollection,b.collection);
  const dir='research/datasets/D025-population-histories';
  const manifest=await read(dir+'/manifest.json'),inventory=await read(dir+'/scores.json');
  assert.equal(manifest.id,'D025');assert.equal(hash(json(manifest)),features.dataset);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.equal(inventory.id,digest(inventory.binding));assert.equal(inventory.id,features.collection);
  assert.equal(inventory.binding.dataset,features.dataset);
  const path=dir+'/fit-nodes19.json.gz';
  assert.equal(features.artifacts[path],inventory.files[path].sha256);
  assert(!Object.hasOwn(features.artifacts,dir+'/test-nodes19.json.gz'));
  const artifacts={};
  async function input(file,entry){
    assert.equal(frozen.artifacts[file],entry.sha256);
    artifacts[file]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(file),entry,file));
  }
  phase='E315 enrollment exclusion';
  const dev='research/datasets/D017-longer-history';
  const original=await read(dev+'/manifest.json'),scores=await read(dev+'/first3-scores.json');
  assert.equal(original.id,'D017');assert.equal(original.role,'development');
  assert.equal(original.receipt,manifest.receipt);assert.equal(hash(json(original)),b.dataset);
  assert.equal(scores.stage,'first3');assert.equal(scores.id,b.collection);
  assert.equal(scores.id,digest(scores.binding));assert.equal(scores.binding.receipt,manifest.receipt);
  assert.equal(scores.binding.dataset,b.dataset);assert.equal(scores.binding.membership,b.membership);
  const oldScores=dev+'/first3-nodes19.json.gz';
  assert.equal(scores.files[oldScores].sha256,b.artifacts[oldScores]);
  await locked(original.code,original.revision);await locked(manifest.code,manifest.revision);
  const exclusion=exclude(await input(dev+'/development.json.gz',original.file),
    await input(dir+'/roster.json.gz',manifest.excluded));
  assert.equal(exclusion.games,13290);assert.equal(exclusion.accounts,15505);
  assert.equal(exclusion.games,original.games);assert.equal(exclusion.accounts,original.accounts);
  assert.equal(exclusion.first,b.membership);
  assert.equal(exclusion.reservedGames,manifest.games);
  assert.equal(exclusion.reservedAccounts,manifest.accounts);
  assert.equal(exclusion.reservedGames,frozen.priorProof.roster.reservedGames);
  assert.equal(exclusion.reservedAccounts,frozen.priorProof.roster.reservedAccounts);
  phase='training partition';
  const {unpack}=await import('../E325-population-histories/inputs.mjs');
  async function trainingRows(){
    const archive=await input(june+'/features.json.gz',features.features);
    archive.rows=fitOnly(archive.rows);
    assert.equal(archive.rows.length,10445);
    assert.equal(archive.rows.length*3,manifest.files.fit.games);
    return unpack(archive,true);
  }
  const {tree}=await input(direct+'/models.json.gz',b.model);
  const {trees:{plain}}=await input(history+'/models.json.gz',h.model);
  assert.equal(tree.names.length,118);assert.equal(plain.names.length,128);
  const items=await trainingRows();
  const training=items.map((row,i)=>{
    assert.equal(row.role,'fit');
    const x=evidence(row,tree,plain);
    assert.deepEqual(Object.keys(x),['B','H','y','sample']);
    if(i===35)console.log('First 36 training inputs reconstructed');
    assert(row.x.single.every(x=>Number.isFinite(x.shipped)));
    return x;
  });
  assert.equal(digest(training),frozen.priorProof.training);
  const groups={general:10000,below:76,lower:369};
  for(const [key,n] of Object.entries(groups))assert.equal(training.filter(r=>r.sample===key).length,n);
  phase='whole-player folds';
  const before=Date.now();
  const fitted=predictions(items,(f,{fit,held})=>{
    assert.equal(fit+held,10000);
    console.log('Verified fold',f,fit,held);
    if(f===0){
      const seconds=(before-start)/1000+5*(Date.now()-before)/1000+180;
      console.log('Projected seconds',Math.round(seconds));assert(seconds<2700);
    }
    assert(Date.now()-start<2700000);
  });
  phase='paired audits';
  const {models,counts,general,extras}=fitted;
  const results={counts,...evaluate(fitted)};
  for(const [key,n] of Object.entries({general:10000,below:63,lower:358,midLow:2903,midHigh:4159})){
    assert.equal(results.one.vs.B[key].n,n);
  }
  assert.equal(results.transfer.below.vs.B.general.n,76);
  assert.equal(results.transfer.lower.vs.B.general.n,369);
  assert.equal(digest(training),frozen.priorProof.training);
  phase='final checks';
  await locked(code,revision);await locked(records,revision);
  const [packed,model]=pack(models);
  bytes+=packed.length;
  assert(bytes<32*1024*1024);
  await writeFile(out+'/models.json.gz',packed,{flag:'wx'});
  assert.deepEqual(JSON.parse(verifyArtifact(await readFile(out+'/models.json.gz'),model,'models.json.gz')),
    JSON.parse(json(models)));
  const result=await save('results',results),durationMs=Date.now()-start;
  assert(durationMs<2700000);
  await save('run',{revision,stage,role:'June fit only, five player folds',task:'train',
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    engine:'no searches, prior SF19 Lite 20000 nodes',collection:features.collection,
    dataset:features.dataset,membership:features.membership,code,records,artifacts,
    priorProof:{E376:frozen.result,E357:frozen.priorProof.E357,E374:frozen.priorProof.E374,
      training:digest(training),exclusion,held:digest(general),supplemental:digest(extras),groups},
    model,workers:1,bootstrapSeed:322,foldSeed:380,shamSeed:383,cpu:cpus()[0].model,logicalCPUs:availableParallelism(),
    node:process.version,platform:process.platform,receipt,result,durationMs});
  console.log(out,result,bytes,'bytes');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  run().catch(error=>{
    const trace=String(error.stack).split('\n').filter(l=>/^\s+at .*E383-.*mjs:\d+/.test(l)).slice(0,4);
    console.error('E383 stopped',phase,error.code||error.name,trace);
    process.exitCode=1;
  });
}
