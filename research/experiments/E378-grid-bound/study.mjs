import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {availableParallelism,cpus} from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {evidence} from '../E376-grid-coverage/admission.mjs';
import {learn} from '../E376-grid-coverage/grid.mjs';

const exp=n=>'research/experiments/'+n;
const self=exp('E378-grid-bound'),parent=exp('E376-grid-coverage');
const june=exp('E325-population-histories'),direct=exp('E315-moves-recognition'),history=exp('E321-sf19-histories');
const digest=x=>hash(JSON.stringify(x));
let phase='training admission';

// The only field accessed on excluded rows is role. Preserve fit order.
export function fitOnly(rows){
  const selected=[];
  for(const row of rows){
    if(row.role==='fit')selected.push(row);
    else assert.equal(row.role,'cal');
  }
  return selected;
}

// Compare normalized aggregate bytes with the frozen digest. Do not
// parse the prior result tables or depend on any calibration metric.
export function checkPair(a,b,receipt,task,aggregate){
  assert.equal(a.stage,'main');assert.equal(b.stage,'replay');
  assert.equal(a.task,task);assert.equal(a.receipt,receipt);
  assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort());
  for(const k of Object.keys(a)){
    if(!['stage','durationMs','command'].includes(k))assert.deepEqual(a[k],b[k],k);
  }
  assert.equal(a.result,aggregate);
}

async function run(){
  const [stage,revision,...extra]=process.argv.slice(2),start=Date.now();
  assert(['main','replay'].includes(stage)&&!extra.length);
  assert.match(revision,/^[0-9a-f]{40}$/);assert.equal(availableParallelism(),1);
  const own=['study.mjs','plan.md','replay.ps1','bound.mjs','bound.test.mjs','admission.test.mjs','admission.md'];
  const dependencies=['E376-grid-coverage/admission.mjs','E376-grid-coverage/grid.mjs',
    'E357-strength-ranges/ranges.mjs','E357-strength-ranges/audit.mjs',
    'E325-population-histories/inputs.mjs','E325-population-histories/source.mjs',
    'E321-sf19-histories/model.mjs','E291-error-direction/base.mjs','E289-beginner-validation/scores.mjs',
    'E284-high-ratings/source.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs',
    'E281-paired-accuracy/panel.mjs'];
  const code=await fingerprints([...own.map(k=>self+'/'+k),...dependencies.map(exp)]);
  await locked(code,revision);
  const {data,verifyArtifact}=await permission('train');
  assert.equal(data.receipt.purpose,'train');
  const receipt=hash(json(data.receipt)),out='research/runs/E378/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  async function save(name,value){
    const text=json(value);
    bytes+=Buffer.byteLength(text);
    assert(bytes<16*1024*1024);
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
    if(file!==parent+'/models.json.gz')assert.equal(frozen.artifacts[file],entry.sha256);
    artifacts[file]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(file),entry,file));
  }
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
  const training=(await trainingRows()).map((row,i)=>{
    assert.equal(row.role,'fit');
    const x=evidence(row,tree,plain);
    assert.deepEqual(Object.keys(x),['B','H','y','sample']);
    if(i===35)console.log('First 36 training inputs reconstructed');
    return x;
  });
  assert.equal(digest(training),frozen.priorProof.training);
  const groups={general:10000,below:76,lower:369};
  for(const [key,n] of Object.entries(groups))assert.equal(training.filter(r=>r.sample===key).length,n);
  phase='grid reproduction';
  const model=await input(parent+'/models.json.gz',frozen.model);
  const rebuilt=learn(training);
  assert.deepEqual(rebuilt.model,model);
  const [,entry]=pack(rebuilt.model);
  assert.deepEqual(entry,frozen.model);
  assert.equal(digest(training),frozen.priorProof.training);
  const grid=digest(model);
  phase='fit-only certificate';
  const {certificate}=await import('./bound.mjs');
  const results=certificate(training,model);
  assert.equal(digest(training),frozen.priorProof.training);
  assert.equal(digest(model),grid);
  phase='final checks';
  await locked(code,revision);await locked(records,revision);
  const result=await save('results',results),durationMs=Date.now()-start;
  assert(durationMs<1800000);
  await save('run',{revision,stage,role:'June fit only, empirical grid bound',task:'train',
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    engine:'no searches, prior SF19 Lite 20000 nodes',collection:features.collection,
    dataset:features.dataset,membership:features.membership,code,records,artifacts,
    priorProof:{E376:frozen.result,E357:frozen.priorProof.E357,E374:frozen.priorProof.E374,
      training:digest(training),grid,model:entry.sha256,trace:digest(rebuilt.training),groups},
    workers:1,cpu:cpus()[0].model,logicalCPUs:availableParallelism(),node:process.version,
    platform:process.platform,receipt,result,durationMs});
  console.log(out,result,bytes,'bytes');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  run().catch(error=>{
    const trace=String(error.stack).split('\n').filter(l=>/^\s+at .*E378-.*mjs:\d+/.test(l)).slice(0,4);
    console.error('E378 stopped',phase,error.code||error.name,trace);
    process.exitCode=1;
  });
}
