// June only. Use replay.ps1 to prepare a fresh committed export.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {availableParallelism,cpus} from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {inputs,matched} from '../E336-direction-risk/inputs.mjs';
import {predict} from '../E344-persistent-errors/model.mjs';
import {calibrate as persistenceRules} from '../E344-persistent-errors/cells.mjs';
import {forecast,calibrate,apply} from '../E336-direction-risk/model.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {evaluate,pairs} from './region.mjs';

const [stage,revision,...extra]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&!extra.length);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(head(),revision);
assert.equal(availableParallelism(),1);
const exp=name=>'research/experiments/'+name;
const study=exp('E356-joint-safety'),source=exp('E344-persistent-errors');
const danger=exp('E336-direction-risk');
const june=exp('E325-population-histories'),earlier=exp('E321-sf19-histories');
const own=['study.mjs','plan.md','replay.ps1','region.mjs','region.test.mjs'];
const proof=(folder,name)=>['','-replay','-results'].map(s=>folder+'/'+name+s+'.json');
const dependencies=['E344-persistent-errors/model.mjs','E344-persistent-errors/cells.mjs',
  'E344-persistent-errors/persistence.mjs','E336-direction-risk/inputs.mjs','E336-direction-risk/model.mjs',
  'E325-population-histories/guard.mjs','E325-population-histories/inputs.mjs',
  'E322-weighted-histories/audit.mjs','E322-weighted-histories/weighted.mjs','E322-weighted-histories/inputs.mjs','E322-weighted-histories/model.mjs',
  'E284-high-ratings/source.mjs','E289-beginner-validation/scores.mjs',
  'E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs'];
const code=await fingerprints([...own.map(k=>study+'/'+k),...dependencies.map(exp)]);
committed(code,revision);
const {rows,record,data,verifyArtifact}=await inputs('train');
assert.equal(data.receipt.purpose,'train');
const out='research/runs/E356/'+stage+'-'+start;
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
const records=await fingerprints([...proof(june,'features'),...[source,june,earlier,danger].flatMap(k=>proof(k,'train'))]);
committed(records,revision);
const models={},artifacts={[june+'/features.json.gz']:record.features.sha256};
for(const folder of [source,june,earlier,danger]){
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
const risk=await read(danger+'/train.json'),riskControl=await read(danger+'/train-results.json');
for(const [path,digest] of Object.entries(risk.artifacts))assert.equal(artifacts[path],digest);
assert.deepEqual(models[danger].rules,riskControl.rules);
assert.equal(models[danger].selected,riskControl.selected);
assert.deepEqual(fit.rules,control.rules);
const prior={H:models[earlier].trees.plain,R:models[june].model.pairs[1].residual};
assert.equal(rows.filter(r=>r.role==='fit').length,10445);
const cal=rows.filter(r=>r.role==='cal');
assert.equal(cal.length,2317);
assert.equal(rows.length,10445+2317);
assert(cal.every(r=>r.sample==='general'&&r.weight>=1&&r.gameY[0]===r.y));
const targets=cal.map((r,i)=>{
  const predicted=predict(r,prior,fit.trees);
  const x=forecast(r,prior.H,models[danger].trees);
  assert.equal(x.b,predicted.B);
  assert.equal(x.h,predicted.H);
  assert.equal(x.shipped,predicted.shipped);
  assert(Object.values(predicted).every(Number.isFinite));
  if(i===35)console.log('First 36 E336 and E344 calibration forecasts verified');
  return {role:r.role,y:r.y,weight:r.weight,...predicted,...x};
});
assert.deepEqual(calibrate(targets),riskControl.rules);
assert.deepEqual(persistenceRules(targets),control.rules);
function parity(expected,values){
  const actual=audit(pairs(targets,values));
  for(const [k,v] of Object.entries(actual)){
    for(const field of ['n','weighted','base','next','raw','shown'])assert.deepEqual(v[field],expected[k][field]);
    assert.equal(v.gain.gain,expected[k].gain.gain);
  }
}
parity(riskControl.tables.primary,targets.map(r=>apply(r,riskControl.rules).primary));
for(const key of ['B','H','P','shipped'])parity(control.tables[key],targets.map(r=>r[key]));
console.log('Verified control tables and calibration rules');
const report=evaluate(targets);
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
  workers:1,seed:344,bootstrapSeed:322,cpu:cpus()[0].model,logicalCPUs:availableParallelism(),node:process.version,
  platform:process.platform,receipt,result,durationMs});
console.log(out,result,bytes,'bytes');
