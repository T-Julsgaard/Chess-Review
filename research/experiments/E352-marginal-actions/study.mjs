// June only. Use replay.ps1 to prepare a fresh committed export.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {availableParallelism,cpus} from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {inputs,matched} from '../E336-direction-risk/inputs.mjs';
import {forecast} from '../E345-action-values/actions.mjs';
import {reconstruct} from './policy.mjs';
import {verifyControls,evaluateCalibration} from './model.mjs';
const [stage,revision,...extra]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&!extra.length);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(head(),revision);
assert.equal(availableParallelism(),1);
const exp=name=>'research/experiments/'+name;
const study=exp('E352-marginal-actions'),source=exp('E345-action-values');
const june=exp('E325-population-histories'),earlier=exp('E321-sf19-histories');
const own=['study.mjs','plan.md','replay.ps1','effects.mjs','policy.mjs','model.mjs','study.test.mjs'];
const proof=(folder,name)=>['','-replay','-results'].map(s=>folder+'/'+name+s+'.json');
const dependencies=['E345-action-values/model.mjs','E345-action-values/actions.mjs',
  'E345-action-values/thresholds.mjs','E336-direction-risk/inputs.mjs','E336-direction-risk/model.mjs',
  'E325-population-histories/guard.mjs','E325-population-histories/inputs.mjs',
  'E322-weighted-histories/audit.mjs','E322-weighted-histories/inputs.mjs','E322-weighted-histories/model.mjs',
  'E284-high-ratings/source.mjs','E289-beginner-validation/scores.mjs',
  'E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs'];
const code=await fingerprints([...own.map(k=>study+'/'+k),...dependencies.map(exp)]);
committed(code,revision);
const {rows,record,data,verifyArtifact}=await inputs('train');
assert.equal(data.receipt.purpose,'train');
const out='research/runs/E352/'+stage+'-'+start;
await mkdir(out,{recursive:true});
let bytes=0;
async function save(name,value){
  const text=json(value);
  bytes+=Buffer.byteLength(text);
  assert(bytes<16*1024*1024);
  await writeFile(out+'/'+name+'.json',text,{flag:'wx'});
  return hash(text);
}
const receipt=await save('receipt',data.receipt);
const records=await fingerprints([...proof(june,'features'),...[source,earlier].flatMap(k=>proof(k,'train'))]);
committed(records,revision);
const models={},artifacts={[june+'/features.json.gz']:record.features.sha256};
for(const folder of [source,earlier]){
  const train=await matched(folder,'train','train',data.receipt);
  assert.equal(train.receipt,receipt);
  if(folder===earlier)assert.notEqual(train.dataset,record.dataset);
  else for(const key of ['dataset','membership','collection'])assert.equal(train[key],record[key]);
  const path=folder+'/models.json.gz';
  models[folder]=JSON.parse(verifyArtifact(await readFile(path),train.model,path));
  artifacts[path]=train.model.sha256;
}
const fitted=await read(source+'/train.json');
for(const [path,digest] of Object.entries(artifacts)){
  if(path!==source+'/models.json.gz')assert.equal(fitted.artifacts[path],digest,path);
}
const parent=await read(earlier+'/train.json');
for(const k of ['dataset','membership','collection']) {
  assert.match(parent[k],/^[a-f0-9]{64}$/);
  assert.notEqual(parent[k],record[k]);
  assert.equal(parent[k],fitted.parent[k]);
}
const dataSet=await read('research/datasets/D024-history-calibration/manifest.json');
assert.equal(dataSet.id,'D024');
assert.equal(parent.dataset,hash(json(dataSet)));
const direct='research/experiments/E315-moves-recognition/models.json.gz';
assert.match(record.artifacts[direct],/^[a-f0-9]{64}$/);
assert.equal(parent.artifacts[direct],record.artifacts[direct]);
assert.equal(fitted.artifacts[direct],record.artifacts[direct]);
artifacts[direct]=record.artifacts[direct];
assert.equal(fitted.role,'June training and cross-fitted calibration only');
assert.equal(fitted.seed,345);
const control=await read(source+'/train-results.json'),fit=models[source];
const H=models[earlier].trees.plain;
assert.equal(H.names.length,128);
assert.equal(rows.filter(r=>r.role==='fit').length,10445);
const cal=rows.filter(r=>r.role==='cal');
assert.equal(cal.length,2317);
assert.equal(rows.length,10445+2317);
assert(cal.every(r=>r.sample==='general'&&r.weight>=1&&r.gameY[0]===r.y));
const targets=cal.map((r,i)=>{
  const {paths,...base}=reconstruct(r,H,fit.models);
  assert.deepEqual(base,forecast(r,H,fit.models));
  if(i===35)console.log('First 36 E345 calibration forecasts matched');
  return {role:r.role,sample:r.sample,y:r.y,weight:r.weight,...base,paths};
});
const old=verifyControls(targets,control,fit);
console.log('E345 held-out controls and rules matched');
const report=evaluateCalibration(targets,old);
assert.deepEqual(await fingerprints(Object.keys(code)),code);
assert.deepEqual(await fingerprints(Object.keys(records)),records);
assert.equal(head(),revision);
const result=await save('results',report);
const durationMs=Date.now()-start;
assert(durationMs<1800000);
await save('run',{revision,stage,role:'June calibration diagnostic only',task:'train',
  command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision,
  engine:'no searches, prior SF19 Lite 20000 nodes',collection:record.collection,
  membership:record.membership,dataset:record.dataset,code,records,artifacts,
  workers:1,seed:345,bootstrapSeed:322,cpu:cpus()[0].model,logicalCPUs:availableParallelism(),node:process.version,
  platform:process.platform,receipt,result,durationMs});
console.log(out,result,bytes,'bytes');
