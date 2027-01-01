import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {matched,inputs} from '../E336-direction-risk/inputs.mjs';
import {develop} from './model.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(task==='train'&&['main','replay'].includes(stage)&&process.argv.length===4);
const study='research/experiments/E345-action-values';
const origin='research/experiments/E325-population-histories';
const prior='research/experiments/E321-sf19-histories';
const source='research/datasets/D024-history-calibration';
const files=['plan.md','replay.ps1','study.mjs','actions.mjs','thresholds.mjs','model.mjs','model.test.mjs'];
const artifacts=(folder,name)=>['','-replay','-results'].map(s=>folder+'/'+name+s+'.json');
const code=await fingerprints([...files.map(k=>study+'/'+k),
  ...artifacts(origin,'features'),...artifacts(prior,'train'),source+'/manifest.json',
  ...['E281-paired-accuracy/panel','E282-rating-models/compact','E282-rating-models/moves',
    'E282-rating-models/evidence','E284-high-ratings/source','E289-beginner-validation/scores',
    'E291-error-direction/base','E321-sf19-histories/model','E322-weighted-histories/inputs',
    'E322-weighted-histories/audit','E322-weighted-histories/weighted',
    'E325-population-histories/guard','E325-population-histories/inputs',
    'E325-population-histories/source','E325-population-histories/prior',
    'E336-direction-risk/inputs','E336-direction-risk/model'].map(k=>'research/experiments/'+k+'.mjs')]);
committed(code,revision);
const {rows,record,data,verifyArtifact}=await inputs('train');
const previous=await matched(prior,'train','train',data.receipt);
const manifest=await read(source+'/manifest.json');
assert.equal(manifest.id,'D024');
assert.equal(previous.dataset,hash(json(manifest)));
for(const k of ['dataset','membership','collection']){
  assert.match(previous[k],/^[a-f0-9]{64}$/);
  assert.notEqual(previous[k],record[k]);
}
const direct='research/experiments/E315-moves-recognition/models.json.gz';
assert.match(record.artifacts[direct],/^[a-f0-9]{64}$/);
assert.equal(record.artifacts[direct],previous.artifacts[direct]);
const model=prior+'/models.json.gz';
const H=JSON.parse(verifyArtifact(await readFile(model),previous.model,model)).trees.plain;
assert.equal(H.names.length,128);
const out='research/runs/E345/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage,
  role:'June training and cross-fitted calibration only',seed:345,bootstrapSeed:322,
  engine:'frozen focal SF19 Lite 20000 nodes, one thread, no new searches',
  receipt:hash(json(data.receipt)),collection:record.collection,dataset:record.dataset,membership:record.membership,
  parent:{dataset:previous.dataset,collection:previous.collection,membership:previous.membership},
  artifacts:{[origin+'/features.json.gz']:record.features.sha256,[model]:previous.model.sha256,
    [direct]:record.artifacts[direct]},
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
const {fit,results}=develop(rows,H);
const [bytes,entry]=pack(fit),raw=json(results);
assert(bytes.length+Buffer.byteLength(raw)<64*2**20);
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(raw);meta.model=entry;meta.durationMs=Date.now()-start;
assert(meta.durationMs<3600000);
await save('models.json.gz',bytes);
await save('results.json',raw);
await save('run.json',json(meta));
console.log(out,meta.result,entry.sha256,meta.durationMs);
