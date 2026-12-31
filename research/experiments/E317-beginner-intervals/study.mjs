import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {study,ledger,panel} from './panel.mjs';
import {inputs,train,predict,combine,calibrate,samples,subset} from './model.mjs';
import {evaluate} from './metrics.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['train','test'].includes(task)&&['main','replay'].includes(stage));
const fitting=task==='train',prior='research/experiments/E290-beginner-peers';
const files=['plan.md','source.mjs','prior.mjs','panel.mjs','replay.ps1','study.mjs','metrics.mjs','model.mjs','model.test.mjs'];
if(!fitting)files.push('train.json','train-replay.json','train-results.json');
const code=await fingerprints([...files.map(f=>study+'/'+f),prior+'/train.json',prior+'/board.mjs',
  ledger+'/manifest.json',ledger+'/registration-replay.json',ledger+'/acquisition.json',
  'lib/public-scoring.js',...['E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs',
  'E282-rating-models/moves.mjs','E284-high-ratings/source.mjs','E284-high-ratings/style.mjs',
  'E285-engine-performance/performance.mjs','E289-beginner-validation/scores.mjs','E291-error-direction/base.mjs',
  'E294-decisive-mistakes/panel.mjs','E311-sf19-peers/metrics.mjs'].map(k=>'research/experiments/'+k)]);
committed(code,revision);
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel(task);
const receipt=hash(json(data.receipt)),artifacts={};
async function trained(folder,file){
  const inv=await read(folder+'/train.json'),path=folder+'/'+file;
  await locked(inv.code,inv.revision);
  assert.equal(inv.receipt,hash(json({...data.receipt,purpose:'train'})));
  artifacts[path]=inv.model.sha256;
  return JSON.parse(verifyArtifact(await readFile(path),inv.model,path));
}
const base=await trained(prior,'model.json.gz');
const out='research/runs/E317/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node '+study+'/study.mjs '+task+' '+stage,
  role:fitting?'fit and calibration':'held-out test',seed:317,bootstrapSeed:311,engine:null,receipt,
  dataset:hash(json(manifest)),membership,artifacts,node:process.version,platform:process.platform,cpu:os.cpus()[0].model};

const fit=[],histories=[],seen={};
for(let i=0;i<games.length;i+=3){
  const a=games[i];
  const role=a.role==='train'?((seen[a.sample]=(seen[a.sample]??0)+1)%4===0?'shape':'fit'):a.role;
  const focal=g=>g.players.find(p=>p.id===g.focal);
  const h={role,y:focal(a).rating,general:a.sample==='general',rich:[]};
  for(const g of games.slice(i,i+3)){
    const features=inputs(Chess,g.moves,g.timeControl,base);
    if(role==='fit'){
      for(const p of g.players)fit.push({role,rich:features[p.color],y:p.rating});
    }else h.rich.push(features[focal(g).color]);
  }
  if(role!=='fit')histories.push(h);
  if(i===9||i%1500===1497)console.log('Verified games',i+3);
}
assert.equal(games.length,fit.length/2+histories.length*3);
const horizon=(models,n)=>histories.map(({role,y,general,rich})=>({
  role,y,general,...combine(rich.slice(0,n).map(x=>predict(models,x)),n)
}));
let results;
if(fitting){
  const models=train(fit),calibration={};
  results={games:games.length,fitHistories:fit.length/6,fitSides:fit.length,
    fitBelow:fit.filter(r=>r.y<800).length,fitLower:fit.filter(r=>r.y>=800&&r.y<1000).length,
    features:models.low.names.length};
  for(const n of [1,3]){
    const rows=horizon(models,n);
    const reserved=rows.filter(r=>r.role==='shape'),cal=rows.filter(r=>r.role==='calibration');
    assert.equal(rows.length,reserved.length+cal.length);
    const {symmetric,offsets,worst}=calibration[n]=calibrate(reserved,cal);
    results[n]={shape:reserved.length,calibration:cal.length,
      groups:Object.fromEntries(samples.map(k=>[k,subset(cal,k).length])),symmetric,offsets,worst};
  }
  const [bytes,entry]=pack({models,calibration});
  await save('models.json.gz',bytes);meta.model=entry;
}else{
  assert(!fit.length&&histories.every(h=>h.role==='test'));
  const a=await read(study+'/train.json'),b=await read(study+'/train-replay.json');
  for(const k of ['code','receipt','model','artifacts','result','dataset','membership'])assert.deepEqual(a[k],b[k]);
  assert.equal(a.dataset,meta.dataset);assert.equal(a.result,hash(json(await read(study+'/train-results.json'))));
  const {models,calibration}=await trained(study,'models.json.gz');
  results={games:games.length,one:evaluate(horizon(models,1),calibration[1]),
    three:evaluate(horizon(models,3),calibration[3])};
}
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results.json',json(results));await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
