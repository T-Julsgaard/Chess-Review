import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {panel,side,rating} from '../E325-population-histories/panel.mjs';
import {inputs,matched} from '../E336-direction-risk/inputs.mjs';
import {choices,names} from './choices.mjs';
import {order,learner,band,summary,evidence} from './logit.mjs';
import {develop} from './fit.mjs';

const study='research/experiments/E346-choice-habits';
const june='research/experiments/E325-population-histories',older='research/experiments/E321-sf19-histories';
const parent='research/experiments/E344-persistent-errors';
const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(task==='train'&&['main','replay'].includes(stage));
const {data,verifyArtifact,rows,record}=await inputs(task);
const binding=await matched(parent,task,task,data.receipt);
const source=june+'/features.json.gz';
assert.equal(binding.artifacts[source],record.features.sha256);
const own=['study.mjs','choices.mjs','logit.mjs','fit.mjs','plan.md','choices.md','replay.ps1',
  'choices.test.mjs','logit.test.mjs'];
const code=await fingerprints([...Object.keys(record.code),...Object.keys(binding.code),
  ...own.map(k=>study+'/'+k),...['train.json','train-replay.json','train-results.json'].map(k=>parent+'/'+k),
  'research/experiments/E325-population-histories/prior.mjs']);
committed(code,revision);
const out='research/runs/E346/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const artifacts={[source]:record.features.sha256};
async function loadModel(folder){
  const inv=await matched(folder,task,task,data.receipt);
  for(const k of ['dataset','membership','collection']){
    if(folder===older)assert.notEqual(inv[k],record[k]);
    else assert.equal(inv[k],record[k]);
  }
  const path=folder+'/models.json.gz';
  if(folder!==parent)assert.equal(binding.artifacts[path],inv.model.sha256);
  artifacts[path]=inv.model.sha256;
  return JSON.parse(verifyArtifact(await readFile(path),inv.model,path));
}
const prior={H:(await loadModel(older)).trees.plain,R:(await loadModel(june)).model.pairs[1].residual};
const {trees}=await loadModel(parent),control=await read(parent+'/train-results.json');
const {games,Chess,manifest,membership,data:original}=await panel(task);
assert.deepEqual(original.receipt,data.receipt);
assert.equal(record.dataset,hash(json(manifest)));
assert.equal(record.membership,membership);
assert.equal(games.length,rows.length*3);
const keys=rows.map((r,i)=>{
  const key=order(i),fold=key&1;
  for(let j=0;j<3;j++){
    const g=games[i*3+j];
    assert.equal(g.role,r.role);assert.equal(g.sample,r.sample);
    assert.equal(g.weight,r.weight);assert.equal(rating(g),r.gameY[j]);
    assert.equal(g.decisionCounts[side(g)],r.q[j].n);
  }
  return {i,key,fold};
});
const sorted=keys.filter(({i})=>rows[i].role==='fit').sort((a,b)=>a.key-b.key||a.i-b.i);
assert.equal(sorted.length,10445);
const coverage=[0,1].map(fold=>[0,1,2].map(k=>{
  const group=sorted.filter(v=>v.fold===fold&&band(rows[v.i].y)===k);
  return {players:group.length,steps:group.reduce((n,{i})=>n+rows[i].q.reduce((s,q)=>s+q.n,0),0)};
}));
const policies=coverage.map(groups=>groups.map(g=>learner(names.length,g.steps)));
function parse(i,j){
  const g=games[3*i+j],d=choices(Chess,g.moves,side(g));
  assert.equal(d.length,rows[i].q[j].n);
  for(const [k,v] of d.entries()){
    assert(v.ply>=0&&v.ply<g.moves.length&&(!k||v.ply>d[k-1].ply));
    assert.equal(v.ply%2,side(g)==='w'?0:1);
  }
  return d;
}
const before=Date.now();
let seen=0,steps=0,alternatives=0;
for(const {i,fold} of sorted){
  const policy=policies[fold][band(rows[i].y)];
  for(let j=0;j<3;j++){
    for(const move of parse(i,j))policy.add(move);
    if(++seen===36){
      const seconds=(before-start)/1000+(Date.now()-before)*(sorted.length*3+games.length)/36000+180;
      console.log('Projected total seconds',Math.round(seconds));assert(seconds<5400);
    }
    if(seen%5000===0)console.log('Policy games',seen);
  }
}
const weights=policies.map(group=>group.map(p=>p.finish()));
const summaries=keys.map(({i,fold})=>{
  const parts=[0,1,2].map(j=>evidence(weights[1-fold],parse(i,j)));
  for(const p of parts){steps+=p.n;alternatives+=p.options}
  if((i+1)%1000===0)console.log('Verified histories',i+1);
  return summary(parts);
});
const {fit,results}=develop(rows,summaries,prior,trees,control);
const [bytes,model]=pack({...fit,names,weights,summaries});
const raw=json({...results,coverage,steps,alternatives});
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,task,revision,code,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage,
  role:'June fit and calibration only',seed:346,bootstrapSeed:322,calibrationSeed:344,
  receipt:hash(json(data.receipt)),collection:record.collection,dataset:record.dataset,membership,artifacts,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,model,result:hash(raw),durationMs:Date.now()-start};
assert(meta.durationMs<5400000);
assert(bytes.length+Buffer.byteLength(raw+json(meta)+json(data.receipt))<64*2**20);
await save('models.json.gz',bytes);await save('results.json',raw);await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
