import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {develop,confirm} from './model.mjs';
import {study,matched,inputs} from './inputs.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['train','test'].includes(task)&&['main','replay'].includes(stage));
const fitting=task==='train',name=fitting?'features':'holdout';
const files=['plan.md','rules.md','replay.ps1','study.mjs','inputs.mjs','model.mjs',
  'model.test.mjs','guard.mjs','guard.test.mjs','source.mjs',
  ...['','-replay','-results'].map(s=>name+s+'.json')];
if(!fitting)files.push('train.json','train-replay.json','train-results.json');
const code=await fingerprints([...files.map(f=>study+'/'+f),
  ...['E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs',
    'E284-high-ratings/source.mjs','E289-beginner-validation/scores.mjs','E291-error-direction/base.mjs',
    'E322-weighted-histories/model.mjs','E322-weighted-histories/inputs.mjs',
    'E322-weighted-histories/audit.mjs','E322-weighted-histories/weighted.mjs','E322-weighted-histories/train.json',
    'E321-sf19-histories/model.mjs','E321-sf19-histories/train.json'].map(k=>'research/experiments/'+k)]);
committed(code,revision);
const {rows,record,data,verifyArtifact}=await inputs(task);
const out='research/runs/E325/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage,
  role:fitting?'fit and calibration':'independent August confirmation',seed:325,bootstrapSeed:322,
  receipt:hash(json(data.receipt)),collection:record.collection,dataset:record.dataset,membership:record.membership,
  artifacts:{[study+'/'+name+'.json.gz']:record.features.sha256},
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
async function trained(folder){
  const inv=await matched(folder,'train','train',{...data.receipt,purpose:'train'});
  const file=folder+'/models.json.gz';
  if(folder===study){
    assert.equal(inv.collection,record.collection);assert.equal(inv.dataset,record.dataset);
    assert.notEqual(inv.membership,record.membership);
  }else assert.notEqual(inv.dataset,record.dataset);
  meta.artifacts[file]=inv.model.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),inv.model,file));
}
const previous=await trained('research/experiments/E321-sf19-histories');
const recent=await trained('research/experiments/E322-weighted-histories');
assert.equal(hash(json(previous.trees.plain)),hash(json(recent.model.pairs[1].direct)));
const prior={plain:previous.trees.plain,weighted:recent.model.pairs[.0625]};
let results;
if(fitting){
  const developed=develop(rows,prior);
  results=developed.results;
  const [bytes,entry]=pack(developed.fit);
  await save('models.json.gz',bytes);meta.model=entry;
}else{
  const fit=await trained(study),cal=await read(study+'/train-results.json');
  for(const k of ['one','three'])assert.deepEqual(fit.selection[k],cal[k].selection);
  results=confirm(rows,prior,fit);
}
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const raw=json(results);
assert(Buffer.byteLength(raw)+(meta.model?.bytes??0)+record.features.bytes<256*2**20);
meta.result=hash(raw);meta.durationMs=Date.now()-start;
await save('results.json',raw);await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
