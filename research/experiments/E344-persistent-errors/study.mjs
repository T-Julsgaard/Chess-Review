import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {develop,confirm} from './model.mjs';
import {matched,inputs,study as previousStudy} from '../E336-direction-risk/inputs.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {primary} from './cells.mjs';
const study='research/experiments/E344-persistent-errors';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['train','test'].includes(task)&&['main','replay'].includes(stage));
const fitting=task==='train',name=fitting?'features':'holdout';
const origin=fitting?'research/experiments/E325-population-histories':previousStudy;
const files=['plan.md','replay.ps1','study.mjs','cells.mjs','model.mjs','model.test.mjs','features.md','persistence.mjs','persistence.test.mjs'];
if(!fitting)files.push('train.json','train-replay.json','train-results.json');
const code=await fingerprints([...files.map(f=>study+'/'+f),
  ...['','-replay','-results'].map(s=>origin+'/'+name+s+'.json'),
  ...['E336-direction-risk/inputs.mjs','E336-direction-risk/model.mjs','E325-population-histories/train.json',
    'E325-population-histories/train-replay.json','E325-population-histories/train-results.json',
    'E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs',
    'E284-high-ratings/source.mjs','E289-beginner-validation/scores.mjs','E291-error-direction/base.mjs',
    'E325-population-histories/guard.mjs','E325-population-histories/inputs.mjs','E325-population-histories/source.mjs','E322-weighted-histories/model.mjs','E322-weighted-histories/inputs.mjs',
    'E322-weighted-histories/audit.mjs','E322-weighted-histories/weighted.mjs','E322-weighted-histories/train.json',
    'E321-sf19-histories/model.mjs','E321-sf19-histories/train.json'].map(k=>'research/experiments/'+k)]);
committed(code,revision);
if(!fitting){
  const access=await permission('test');
  const bound=await matched(study,'train','train',{...access.data.receipt,purpose:'train'});
  const modelPath=study+'/models.json.gz';
  access.verifyArtifact(await readFile(modelPath),bound.model,modelPath);
}
const {rows,record,data,verifyArtifact}=await inputs(task);
const out='research/runs/E344/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage,
  role:fitting?'fit and calibration':'independent July confirmation',seed:344,bootstrapSeed:322,
  receipt:hash(json(data.receipt)),collection:record.collection,dataset:record.dataset,membership:record.membership,
  artifacts:{[origin+'/'+name+'.json.gz']:record.features.sha256},
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
async function trained(folder){
  const inv=await matched(folder,'train','train',{...data.receipt,purpose:'train'});
  const file=folder+'/models.json.gz';
  if(folder===study){
    assert.notEqual(inv.collection,record.collection);assert.notEqual(inv.dataset,record.dataset);
    assert.notEqual(inv.membership,record.membership);
  }else if(fitting&&folder.endsWith('E325-population-histories')){
    assert.equal(inv.dataset,record.dataset);
    assert.equal(inv.membership,record.membership);
    assert.equal(inv.collection,record.collection);
  }else assert.notEqual(inv.dataset,record.dataset);
  meta.artifacts[file]=inv.model.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),inv.model,file));
}
const previous=await trained('research/experiments/E321-sf19-histories');
const june='research/experiments/E325-population-histories';
const old=await trained(june);
const prior={H:previous.trees.plain,R:old.model.pairs[1].residual};
let results;
if(fitting){
  const control=(await read(june+'/train-results.json')).three.tables.residual_w4;
  const developed=develop(rows,prior,control);
  results=developed.results;
  const [bytes,entry]=pack(developed.fit);
  await save('models.json.gz',bytes);meta.model=entry;
}else{
  const fit=await trained(study),cal=await read(study+'/train-results.json');
  assert.deepEqual(fit.rules,cal.rules);assert.equal(fit.selection,cal.selection);
  assert.equal(fit.selection,cal.checks[primary].pass?primary:'B');
  results=confirm(rows,prior,fit);
}
assert(Date.now()-start<3600000);
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const raw=json(results);
assert(Buffer.byteLength(raw)+(meta.model?.bytes??0)<64*2**20);
meta.result=hash(raw);meta.durationMs=Date.now()-start;
await save('results.json',raw);await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
