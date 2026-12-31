import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {fit,evaluate} from './model.mjs';
import {study,prior,matched,inputs} from './inputs.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['train','test'].includes(task)&&['main','replay'].includes(stage));
const fitting=task==='train',name=fitting?'features':'holdout';
const files=['plan.md','rules.md','replay.ps1','study.mjs','inputs.mjs','model.mjs',
  'model.test.mjs','weighted.mjs','weighted.test.mjs','audit.mjs','audit.test.mjs',
  ...['','-replay','-results'].map(s=>name+s+'.json')];
if(!fitting)files.push('train.json','train-replay.json','train-results.json');
const code=await fingerprints([...files.map(f=>study+'/'+f),
  ...['E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs',
    'E284-high-ratings/source.mjs','E289-beginner-validation/scores.mjs','E291-error-direction/base.mjs',
    'E321-sf19-histories/model.mjs','E321-sf19-histories/train.json'].map(k=>'research/experiments/'+k)]);
committed(code,revision);
const {rows,record,data,verifyArtifact}=await inputs(task);
const out='research/runs/E322/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node '+study+'/study.mjs '+task+' '+stage,
  role:fitting?'fit and calibration':'exposed diagnostic',seed:322,bootstrapSeed:322,
  receipt:hash(json(data.receipt)),collection:record.collection,dataset:record.dataset,membership:record.membership,
  artifacts:{[study+'/'+name+'.json.gz']:record.features.sha256},
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
async function trained(folder){
  const inv=await matched(folder,'train','train',{...data.receipt,purpose:'train'});
  const file=folder+'/models.json.gz';
  assert.equal(inv.collection,record.collection);
  meta.artifacts[file]=inv.model.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),inv.model,file));
}
let results;
if(fitting){
  const previous=await trained(prior);
  const a=rows.filter(r=>r.role==='fit'),cal=rows.filter(r=>r.role==='cal');
  assert.equal(a.length,2184);assert.equal(a.filter(r=>r.extra).length,412);
  assert.equal(cal.length,806);
  const model=fit(a,cal);
  assert.equal(hash(json(model.pairs[1].direct)),hash(json(previous.trees.plain)),'Unit weight parity');
  assert.deepEqual(model.map,previous.maps.base);
  const {finalists,summary,details}=evaluate(cal,model);
  results={finalists,summary,details};
  const [bytes,entry]=pack({model,finalists});
  await save('models.json.gz',bytes);meta.model=entry;
}else{
  const {model,finalists}=await trained(study);
  assert.deepEqual(finalists,(await read(study+'/train-results.json')).finalists);
  results=evaluate(rows,model,finalists);
  const reference=await read(prior+'/test-results.json');
  for(const k of ['general','below','lower','midLow','midHigh','upperAll']){
    const a=results.details.direct_w16[k],b=reference.groups[k==='upperAll'?'upper':k];
    assert.equal(a.n,b.n);assert(Math.abs(a.next.mae-b.plain.mae)<1e-8);
    assert.deepEqual(a.raw.sampled,b.plain.raw.sampled);
    assert.deepEqual(a.shown.sampled,b.plain.shown.sampled);
  }
}
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results.json',json(results));await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
