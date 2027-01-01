// June only. Use replay.ps1 to prepare a fresh committed export.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {availableParallelism,cpus} from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {inputs,matched} from '../E336-direction-risk/inputs.mjs';
import {predict} from '../E344-persistent-errors/model.mjs';
import {primary} from '../E344-persistent-errors/cells.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {signals,ranges} from '../E357-strength-ranges/ranges.mjs';
import {report} from '../E357-strength-ranges/audit.mjs';
import {compute} from './inverse.mjs';

const [stage,revision,...extra]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&!extra.length);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(head(),revision);
assert.equal(availableParallelism(),1);
const exp=name=>'research/experiments/'+name;
const study=exp('E374-inverted-ranges'),parent=exp('E357-strength-ranges'),source=exp('E344-persistent-errors');
const june=exp('E325-population-histories'),earlier=exp('E321-sf19-histories');
const own=['study.mjs','plan.md','replay.ps1','inverse.mjs','inverse.test.mjs'];
const proof=(folder,name)=>['','-replay','-results'].map(s=>folder+'/'+name+s+'.json');
const dependencies=['E357-strength-ranges/ranges.mjs','E357-strength-ranges/audit.mjs','E344-persistent-errors/model.mjs','E344-persistent-errors/cells.mjs',
  'E344-persistent-errors/persistence.mjs','E336-direction-risk/inputs.mjs','E336-direction-risk/model.mjs',
  'E325-population-histories/guard.mjs','E325-population-histories/inputs.mjs',
  'E322-weighted-histories/audit.mjs','E322-weighted-histories/inputs.mjs','E322-weighted-histories/model.mjs',
  'E284-high-ratings/source.mjs','E289-beginner-validation/scores.mjs',
  'E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs'];
const code=await fingerprints([...own.map(k=>study+'/'+k),...dependencies.map(exp)]);
committed(code,revision);
const {rows,record,data,verifyArtifact}=await inputs('train');
assert.equal(data.receipt.purpose,'train');
const out='research/runs/E374/'+stage+'-'+start;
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
const records=await fingerprints([...proof(parent,'train'),...proof(june,'features'),...[source,june,earlier].flatMap(k=>proof(k,'train'))]);
committed(records,revision);
const models={},artifacts={[june+'/features.json.gz']:record.features.sha256};
for(const folder of [source,june,earlier]){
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
const control=await read(source+'/train-results.json'),fit=models[source];
assert.equal(fit.selection,control.selection);
assert.equal(fit.selection,control.checks[primary].pass?primary:'B');
assert.deepEqual(fit.rules,control.rules);
const prior={H:models[earlier].trees.plain,R:models[june].model.pairs[1].residual};
assert.equal(rows.filter(r=>r.role==='fit').length,10445);
const cal=rows.filter(r=>r.role==='cal');
assert.equal(cal.length,2317);
assert.equal(rows.length,10445+2317);
assert(cal.every(r=>r.sample==='general'&&r.weight>=1&&r.gameY[0]===r.y));
const targets=cal.map((r,i)=>{
  const predicted=predict(r,prior,fit.trees);
  assert(Object.values(predicted).every(Number.isFinite));
  if(i===35)console.log('First 36 calibration inputs reconstructed');
  return {y:r.y,weight:r.weight,...signals({...predicted,direct:r.direct})};
});
for(const key of ['B','H','P']){
  const paired=targets.map(r=>({weight:r.weight,y:r.y,base:r.B,next:r[key]}));
  assert.deepEqual(audit(paired,5000),control.tables[key]);
}
const original=await matched(parent,'train','train',data.receipt);
assert.equal(original.receipt,receipt);
assert.deepEqual(original.artifacts,artifacts);
for(const key of ['dataset','membership','collection'])assert.equal(original[key],record[key]);
const earlierValues=ranges(targets);
const reproduced={parts:earlierValues.parts,...report(targets,earlierValues.values)};
assert.equal(hash(json(reproduced)),original.result);
assert.deepEqual(reproduced,await read(parent+'/train-results.json'));
const {parts,geometry,values}=compute(targets);
const pooled=report(targets,values);
const priorRange=report(targets,values.map(({candidate},i)=>({
  control:earlierValues.values[i].candidate,candidate
})));
for(const [k,v] of Object.entries(priorRange.tables)){
  assert.deepEqual(v.control,reproduced.tables[k].candidate);
  assert.deepEqual(v.candidate,pooled.tables[k].candidate);
}
assert.equal(pooled.tables.below.players,45);
assert(!pooled.gates.candidate.pass);
const summary={geometry,pooled,priorRange,original:original.result};
assert.deepEqual(await fingerprints(Object.keys(code)),code);
assert.deepEqual(await fingerprints(Object.keys(records)),records);
assert.equal(head(),revision);
const result=await save('results',{parts,...summary});
const durationMs=Date.now()-start;
assert(durationMs<1800000);
await save('run',{revision,stage,role:'June calibration diagnostic only',task:'train',
  command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision,
  engine:'no searches, prior SF19 Lite 20000 nodes',collection:record.collection,
  membership:record.membership,dataset:record.dataset,code,records,artifacts,
  workers:1,seed:344,bootstrapSeed:322,cpu:cpus()[0].model,logicalCPUs:availableParallelism(),node:process.version,
  platform:process.platform,receipt,result,durationMs});
console.log(out,result,bytes,'bytes');
