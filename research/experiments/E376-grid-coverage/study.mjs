// June only. Use replay.ps1 to prepare a fresh committed export.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {availableParallelism,cpus} from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {inputs,matched} from '../E336-direction-risk/inputs.mjs';
import {predict} from '../E344-persistent-errors/model.mjs';
import {primary} from '../E344-persistent-errors/cells.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {signals,ranges} from '../E357-strength-ranges/ranges.mjs';
import {report} from '../E357-strength-ranges/audit.mjs';
import {compute} from '../E374-inverted-ranges/inverse.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {evidence,exclusions} from './admission.mjs';
import {study} from './outcome.mjs';

let phase='training admission';
async function run(){
  const [stage,revision,...extra]=process.argv.slice(2),start=Date.now();
  assert(['main','replay'].includes(stage)&&!extra.length);
  assert.match(revision,/^[0-9a-f]{40}$/);
  assert.equal(availableParallelism(),1);
  const exp=name=>'research/experiments/'+name;
  const self=exp('E376-grid-coverage'),inversion=exp('E374-inverted-ranges'),parent=exp('E357-strength-ranges'),source=exp('E344-persistent-errors');
  const june=exp('E325-population-histories'),earlier=exp('E321-sf19-histories');
  const direct=exp('E315-moves-recognition'),D='research/datasets/';
  const development=D+'D017-longer-history',supplements=D+'D024-history-calibration',current=D+'D025-population-histories';
  const own=['study.mjs','plan.md','replay.ps1','grid.mjs','grid.test.mjs','outcome.mjs',
    'admission.mjs','admission.test.mjs','admission.md'];
  const proof=(folder,name)=>['','-replay','-results'].map(s=>folder+'/'+name+s+'.json');
  const dependencies=['E374-inverted-ranges/inverse.mjs','E291-error-direction/base.mjs','E357-strength-ranges/ranges.mjs','E357-strength-ranges/audit.mjs','E344-persistent-errors/model.mjs','E344-persistent-errors/cells.mjs',
    'E344-persistent-errors/persistence.mjs','E336-direction-risk/inputs.mjs','E336-direction-risk/model.mjs',
    'E325-population-histories/guard.mjs','E325-population-histories/inputs.mjs',
    'E322-weighted-histories/audit.mjs','E322-weighted-histories/inputs.mjs','E322-weighted-histories/model.mjs',
    'E284-high-ratings/source.mjs','E289-beginner-validation/scores.mjs',
    'E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs'];
  const code=await fingerprints([...own.map(k=>self+'/'+k),...dependencies.map(exp)]);
  committed(code,revision);
  const {rows,record,data,verifyArtifact}=await inputs('train');
  assert.equal(data.receipt.purpose,'train');
  const out='research/runs/E376/'+stage;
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
  const records=await fingerprints([...proof(june,'features'),
    ...[source,june,earlier,direct,parent,inversion].flatMap(k=>proof(k,'train')),
    ...[development,supplements,current].map(dir=>dir+'/manifest.json'),
    ...[supplements,current].map(dir=>dir+'/registration-replay.json'),
    development+'/first3-scores.json',supplements+'/scores.json',current+'/scores.json']);
  committed(records,revision);
  const models={},trains={},artifacts={[june+'/features.json.gz']:record.features.sha256};
  for(const folder of [source,june,earlier]){
    const train=await matched(folder,'train','train',data.receipt);
    trains[folder]=train;
    assert.equal(train.receipt,receipt);
    if(folder===earlier)assert.notEqual(train.dataset,record.dataset);
    else for(const key of ['dataset','membership','collection'])assert.equal(train[key],record[key]);
    const path=folder+'/models.json.gz';
    models[folder]=JSON.parse(verifyArtifact(await readFile(path),train.model,path));
    artifacts[path]=train.model.sha256;
  }
  const fitted=trains[source];
  for(const [path,digest] of Object.entries(artifacts)){
    if(path!==source+'/models.json.gz')assert.equal(fitted.artifacts[path],digest,path);
  }
  const control=await read(source+'/train-results.json'),fit=models[source];
  assert.equal(fit.selection,control.selection);
  assert.equal(fit.selection,control.checks[primary].pass?primary:'B');
  assert.deepEqual(fit.rules,control.rules);
  const prior={H:models[earlier].trees.plain,R:models[june].model.pairs[1].residual};
  phase='external model provenance';
  const old=await matched(direct,'train','train',data.receipt);
  const hist=trains[earlier],modelFile=direct+'/models.json.gz';
  const proofArtifacts={};
  async function input(file,entry){
    proofArtifacts[file]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(file),entry,file));
  }
  assert.equal(old.model.sha256,record.artifacts[modelFile]);
  assert.equal(hist.artifacts[modelFile],old.model.sha256);
  const {tree}=await input(modelFile,old.model);
  assert.equal(tree.names.length,118);assert.equal(prior.H.names.length,128);
  const collectReceipt=hash(json({...data.receipt,purpose:'collect'}));
  async function verified(dir,id){
    const m=await read(dir+'/manifest.json');
    assert.equal(m.id,id);assert.equal(m.receipt,collectReceipt);
    await locked(m.code,m.revision);
    if(dir!==development){
      const repeat=await read(dir+'/registration-replay.json');
      for(const k of ['code','revision','receipt','counts','quotas','accounts','games','files','design','excluded']){
        assert.deepEqual(m[k],repeat[k]);
      }
    }
    return m;
  }
  const a=await verified(development,'D017'),b=await verified(supplements,'D024'),c=await verified(current,'D025');
  assert.equal(a.role,'development');
  assert.equal(hash(json(a)),old.dataset);assert.equal(hash(json(b)),hist.dataset);
  assert.equal(hash(json(c)),record.dataset);
  assert.equal(hist.priorCollection,old.collection);
  const digest=x=>hash(JSON.stringify(x));
  for(const [dir,inventory,train,phaseName,part] of [
    [development,'first3-scores',old,'first3','first3'],[supplements,'scores',hist,'collection','fit']
  ]){
    const inv=await read(dir+'/'+inventory+'.json');
    const file=dir+'/'+part+'-nodes19.json.gz';
    assert.equal(inv.id,digest(inv.binding));assert.equal(inv.id,train.collection);
    assert.equal(inv.stage,phaseName);assert.equal(inv.binding.dataset,train.dataset);
    assert.equal(inv.binding.receipt,collectReceipt);
    assert.equal(inv.files[file].sha256,train.artifacts[file]);
    if(dir===development){
      assert.equal(inv.binding.membership,old.membership);
      assert.equal(hist.artifacts[file],train.artifacts[file]);
    }
  }
  phase='identity exclusions';
  const priorGames=await input(development+'/development.json.gz',a.file);
  const extraGames=await input(supplements+'/fit.json.gz',b.files.fit);
  const reserve=await input(current+'/roster.json.gz',c.excluded);
  assert.equal(priorGames.length,13290);assert.equal(priorGames.length,a.games);
  assert.equal(extraGames.length,1236);assert.equal(extraGames.length,b.files.fit.games);
  assert.equal(reserve.people.length,c.accounts);assert.equal(reserve.games.length,c.games);
  const firstThree=priorGames.filter((_,i)=>i%6<3);
  assert.equal(hash(json(firstThree.map(g=>hash(json(g))))),old.membership);
  const roster=exclusions(reserve,priorGames,extraGames);
  assert.equal(roster.priorAccounts,15505+4*412);
  assert.equal(roster.priorGames,13290+3*412);

  phase='direct and history estimates';
  const training=rows.filter(r=>r.role==='fit').map((r,i)=>{
    const input=evidence(r,tree,prior.H);
    if(i===35)console.log('First 36 training inputs reconstructed');
    return input;
  });
  assert.equal(training.length,10445);
  for(const [key,n] of Object.entries({general:10000,below:76,lower:369})){
    assert.equal(training.filter(r=>r.sample===key).length,n);
  }
  const cal=rows.filter(r=>r.role==='cal');
  assert.equal(cal.length,2317);
  assert.equal(rows.length,10445+2317);
  assert(cal.every(r=>r.sample==='general'&&r.weight>=1&&r.gameY[0]===r.y));
  const targets=cal.map((r,i)=>{
    const input=evidence(r,tree,prior.H);
    const predicted=predict(r,prior,fit.trees);
    assert.equal(input.B,predicted.B);assert.equal(input.H,predicted.H);
    assert(Object.values(predicted).every(Number.isFinite));
    if(i===35)console.log('First 36 calibration inputs reconstructed');
    return {y:r.y,weight:r.weight,...signals({...predicted,direct:r.direct})};
  });
  for(const key of ['B','H','P']){
    const paired=targets.map(r=>({weight:r.weight,y:r.y,base:r.B,next:r[key]}));
    assert.deepEqual(audit(paired,5000),control.tables[key]);
  }
  phase='parent reproduction';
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
  const inverted={parts,geometry,pooled,priorRange,original:original.result};
  const previous=await matched(inversion,'train','train',data.receipt);
  assert.deepEqual(previous.artifacts,artifacts);
  for(const key of ['dataset','membership','collection'])assert.equal(previous[key],record[key]);
  assert.equal(hash(json(inverted)),previous.result);
  assert.deepEqual(inverted,await read(inversion+'/train-results.json'));
  for(const priorRun of [original,previous]){
    for(const [path,value] of Object.entries(priorRun.records))assert.equal(value,records[path]);
  }
  const priorProof={E357:original.result,E374:previous.result,E315:old.model.sha256,E321:hist.model.sha256,
    roster,training:digest(training),calibration:digest(targets),previous:digest(earlierValues.values),inverted:digest(values)};
  phase='grid fit and evaluation';
  const {model,results}=study(training,targets,earlierValues.values,values);
  assert.equal(digest(training),priorProof.training);assert.equal(digest(targets),priorProof.calibration);
  assert.equal(digest(earlierValues.values),priorProof.previous);assert.equal(digest(values),priorProof.inverted);
  phase='final verification';
  assert.deepEqual(await fingerprints(Object.keys(code)),code);
  assert.deepEqual(await fingerprints(Object.keys(records)),records);
  committed(code,revision);committed(records,revision);
  const [packed,entry]=pack(model);
  assert.deepEqual(JSON.parse(verifyArtifact(packed,entry,'models.json.gz')),JSON.parse(json(model)));
  bytes+=packed.length;
  assert(bytes<16*1024*1024);
  await writeFile(out+'/models.json.gz',packed,{flag:'wx'});
  const result=await save('results',results);
  const durationMs=Date.now()-start;
  assert(durationMs<1800000);
  await save('run',{revision,stage,role:'June fit and calibration development only',task:'train',
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    engine:'no searches, prior SF19 Lite 20000 nodes',collection:record.collection,
    membership:record.membership,dataset:record.dataset,code,records,artifacts:{...artifacts,...proofArtifacts},
    model:entry,priorProof,workers:1,bootstrapSeed:322,cpu:cpus()[0].model,logicalCPUs:availableParallelism(),
    node:process.version,platform:process.platform,receipt,result,durationMs});
  console.log(out,result,bytes,'bytes');
}
run().catch(error=>{
  const trace=String(error.stack).split('\n').filter(l=>/^\s+at .*E376-.*mjs:\d+/.test(l)).slice(0,4);
  console.error('E376 stopped',phase,error.code||error.name,trace);
  process.exitCode=1;
});
