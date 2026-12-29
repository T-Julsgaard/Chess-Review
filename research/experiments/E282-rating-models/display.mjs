// Secondary development-only UI audit. No test access, fitting or selection.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {begin,engines} from './sample.mjs';
import {read,json,hash,fingerprints,head} from '../E281-paired-accuracy/panel.mjs';
import {committed} from './compact.mjs';
import {study} from './panel.mjs';
import {fitPeers,shift} from './peers.mjs';
import {contextualRating} from '../../../lib/public-scoring.js';
const code=await fingerprints([study+'/display.mjs','analysis.js',study+'/train.json']);
committed(code,head());
const run=await begin('train'),freeze=await read(study+'/train.json');
assert.deepEqual(freeze.code,run.meta.code);
assert.equal(run.meta.receipt,freeze.receipt);
const file=study+'/models.json.gz';
const models=JSON.parse(run.base.verifyArtifact(await readFile(file),freeze.model,file));
const ui=await readFile('analysis.js','utf8');
assert(ui.includes('const round50 = (v) => Math.round(v / 50) * 50;'));
assert(ui.includes('round50(Math.max(0, Math.min(5000, value)))'));
const show=value=>Math.round(Math.max(0,Math.min(5000,value))/50)*50;
const results={};
for(const e of engines){
  const train=await run.sample(e,'train'),dev=await run.sample(e,'validation');
  const model=e==='sf18'?run.calibration.context.model:run.calibration.context.sf19.model;
  const peer=fitPeers(train.context),chosen=models[e];
  const rows=dev.context.map(r=>{
    const shipped=contextualRating(r.rating,r.quality,r.n,model);
    const before=shipped.adjusted?shipped.rating:r.shipped;
    const prediction=peer(r,chosen.peer);
    const after=r.rating+chosen.scale*shift(prediction,r.n);
    return {rating:r.rating,before,after,rank:prediction.rank,priorRank:shipped.percentile,weak:prediction.effective<20};
  });
  const summarize=(sample,method)=>({sides:sample.length,
    sameBand:sample.filter(r=>show(r[method])===show(r.rating)).length,
    exactHeader:sample.filter(r=>show(r[method])===r.rating).length,
    below:sample.filter(r=>show(r[method])<show(r.rating)).length,
    above:sample.filter(r=>show(r[method])>show(r.rating)).length});
  results[e]={weakSupport:rows.filter(r=>r.weak).length};
  for(const [name,subset] of [['all',rows],['bothTopDecile',rows.filter(r=>r.rank>=.9&&r.priorRank>=.9)]]){
    results[e][name]={current:summarize(subset,'before'),proposed:summarize(subset,'after')};
  }
}
const record={...run.meta,code:{...run.meta.code,...code},command:'node '+study+'/display.mjs',
  role:'descriptive development UI only',models:freeze.model.sha256,results,durationMs:Date.now()-run.meta.start};
await writeFile(run.out+'/display.json',json(record),{flag:'wx'});
console.log(run.out,JSON.stringify(results));
