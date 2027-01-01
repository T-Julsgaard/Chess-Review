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
import {screen} from '../E336-direction-risk/model.mjs';
import {estimate} from '../E282-rating-models/moves.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {fit as train,input,score} from './boost.mjs';

const [stage,revision,...extra]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&!extra.length);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(head(),revision);
assert.equal(availableParallelism(),1);
const exp=name=>'research/experiments/'+name;
const study=exp('E362-band-regret'),source=exp('E344-persistent-errors');
const june=exp('E325-population-histories'),earlier=exp('E321-sf19-histories');
const own=['study.mjs','plan.md','replay.ps1','boost.mjs','boost.test.mjs'];
const proof=(folder,name)=>['','-replay','-results'].map(s=>folder+'/'+name+s+'.json');
const dependencies=['E291-error-direction/base.mjs','E322-weighted-histories/weighted.mjs','E344-persistent-errors/model.mjs','E344-persistent-errors/cells.mjs',
  'E344-persistent-errors/persistence.mjs','E336-direction-risk/inputs.mjs','E336-direction-risk/model.mjs',
  'E325-population-histories/guard.mjs','E325-population-histories/inputs.mjs',
  'E322-weighted-histories/audit.mjs','E322-weighted-histories/inputs.mjs','E322-weighted-histories/model.mjs',
  'E284-high-ratings/source.mjs','E289-beginner-validation/scores.mjs',
  'E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs'];
const code=await fingerprints([...own.map(k=>study+'/'+k),...dependencies.map(exp)]);
committed(code,revision);
const {rows,record,data,verifyArtifact}=await inputs('train');
assert.equal(data.receipt.purpose,'train');
const out='research/runs/E362/'+stage+'-'+start;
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
const records=await fingerprints([...proof(june,'features'),...[source,june,earlier].flatMap(k=>proof(k,'train'))]);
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
const vectors=rows.filter(r=>r.role==='fit').map((r,i)=>{
  const {B,rich}=input(r);
  const H=estimate(prior.H,{rich:r.x.plain});
  assert.equal(Object.keys(rich).length,198);
  if(i===35)console.log('Verified 36 training inputs');
  return {role:r.role,sample:r.sample,y:r.y,B,H,rich};
});
assert.equal(vectors.filter(r=>r.sample==='general').length,10000);
const fixed=train(vectors,false);
console.log('Fixed model trained');
const adaptive=train(vectors,true);
const [packed,model]=pack({fixed,adaptive});
const path=out+'/models.json.gz';
await writeFile(path,packed,{flag:'wx'});
bytes+=packed.length;
const saved=JSON.parse(verifyArtifact(await readFile(path),model,path));
assert.equal(hash(json(saved)),hash(json({fixed,adaptive})));
console.log('Locked both models',model.sha256);
const targets=cal.map((r,i)=>{
  const predicted=predict(r,prior,fit.trees);
  assert(Object.values(predicted).every(Number.isFinite));
  if(i===35)console.log('First 36 calibration inputs reconstructed');
  const sample=input(r);
  assert.equal(predicted.B,sample.B);
  return {y:r.y,weight:r.weight,...predicted,fixed:score(sample,saved.fixed.model),
    adaptive:score(sample,saved.adaptive.model)};
});
for(const key of ['B','H','P']){
  const paired=targets.map(r=>({weight:r.weight,y:r.y,base:r.B,next:r[key]}));
  assert.deepEqual(audit(paired,5000),control.tables[key]);
}
function compare(key,reference='B'){
  return audit(targets.map(r=>({weight:r.weight,y:r.y,base:r[reference],next:r[key]})),5000);
}
const unit=compare('H');
const tables={adaptive:compare('adaptive'),fixed:compare('fixed'),
  vsFixed:compare('adaptive','fixed'),vsOriginal:compare('adaptive','P'),vsShipped:compare('adaptive','shipped')};
const guard=screen(tables.adaptive,unit,false);
const middle=[];
for(const k of ['midLow','midHigh'])for(const m of ['mae','shownMae']){
  const t=tables.adaptive[k];
  if(t.next[m]>Math.min(t.base[m],tables.vsShipped[k].base[m]))middle.push([k,m]);
}
const improves=tables.vsFixed.under2000.gain.gain>0;
const pass=guard.pass&&improves&&!middle.length;
const summary={tables,guard,middle,improves,pass,selection:pass?'seek confirmation':'B',
  logs:{fixed:fixed.log,adaptive:adaptive.log,counts:adaptive.counts,goal:adaptive.goal}};
assert.deepEqual(await fingerprints(Object.keys(code)),code);
assert.deepEqual(await fingerprints(Object.keys(records)),records);
assert.equal(head(),revision);
const result=await save('results',summary);
const durationMs=Date.now()-start;
assert(durationMs<1800000);
await save('run',{revision,stage,role:'June fitting and calibration only',task:'train',
  command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision,
  engine:'no searches, prior SF19 Lite 20000 nodes',collection:record.collection,
  membership:record.membership,dataset:record.dataset,code,records,artifacts,
  workers:1,model,bootstrapSeed:322,cpu:cpus()[0].model,logicalCPUs:availableParallelism(),node:process.version,
  platform:process.platform,receipt,result,durationMs});
console.log(out,result,bytes,'bytes');
