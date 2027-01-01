import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {measures} from '../E311-sf19-peers/model.mjs';
import {observations} from '../E315-moves-recognition/model.mjs';
import {panel,side,rating,ledger} from '../E325-population-histories/panel.mjs';
import {frames} from '../E325-population-histories/source.mjs';
import {inputs,matched} from '../E336-direction-risk/inputs.mjs';
import {names} from '../E346-choice-habits/choices.mjs';
import {alignment,timed,history} from './timing.mjs';
import {develop} from './fit.mjs';

const study='research/experiments/E349-time-evidence';
const june='research/experiments/E325-population-histories',older='research/experiments/E321-sf19-histories';
const parent='research/experiments/E346-choice-habits',persistent='research/experiments/E344-persistent-errors';
const month='2026-06';
let phase='admission';

async function checkAlignment(games,data){
  const indices=new Map(),invalid=new Array(games.length);
  for(const [i,g] of games.entries()){
    const key=g.locator.artifact;
    if(!indices.has(key))indices.set(key,[]);
    indices.get(key).push(i);
  }
  const decode=new TextDecoder('utf-8',{fatal:true});
  for await(const {artifact,frame} of frames(data,month)){
    for(const i of indices.get(artifact)??[]){
      const g=games[i],{start,end}=g.locator;
      assert(start>=0&&start<end&&end<=frame.length&&invalid[i]===undefined);
      invalid[i]=alignment(decode.decode(frame.subarray(start,end)),g.clock,g.moves.length,side(g));
    }
    indices.delete(artifact);
  }
  assert.equal(indices.size,0);
  assert(!invalid.includes(undefined));
  return invalid;
}

async function main(){
  const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
  assert(task==='train'&&['main','replay'].includes(stage));
  const {data,verifyArtifact,rows,record}=await inputs(task);
  const binding=await matched(parent,task,task,data.receipt);
  const source=june+'/features.json.gz';
  assert.equal(binding.artifacts[source],record.features.sha256);
  const own=['study.mjs','timing.mjs','fit.mjs','plan.md','replay.ps1','timing.test.mjs'];
  const code=await fingerprints([...new Set([...Object.keys(record.code),...Object.keys(binding.code),
    ...own.map(k=>study+'/'+k),...['train.json','train-replay.json','train-results.json'].map(k=>parent+'/'+k),
    ledger+'/'+month+'-acquisition.json','lib/chess.js'])]);
  committed(code,revision);
  const out='research/runs/E349/'+task+'-'+stage+'-'+start;
  await mkdir(out,{recursive:true});
  const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
  await save('receipt.json',json(data.receipt));
  const artifacts={[source]:record.features.sha256};
  async function artifact(path,entry){
    artifacts[path]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  }
  async function loadModel(folder){
    const inv=folder===parent?binding:await matched(folder,task,task,data.receipt);
    for(const k of ['dataset','membership','collection']){
      if(folder===older)assert.notEqual(inv[k],record[k]);
      else assert.equal(inv[k],record[k]);
    }
    const path=folder+'/models.json.gz';
    if(folder!==parent)assert.equal(binding.artifacts[path],inv.model.sha256);
    return artifact(path,inv.model);
  }
  const prior={H:(await loadModel(older)).trees.plain,R:(await loadModel(june)).model.pairs[1].residual};
  const {trees}=await loadModel(persistent),choice=await loadModel(parent);
  const control=await read(parent+'/train-results.json');
  assert.deepEqual(choice.names,names);
  assert.equal(choice.summaries.length,rows.length);
  assert.equal(choice.selection,control.selection);

  phase='June source';
  const {games,Chess,manifest,membership,data:original}=await panel(task);
  assert.deepEqual(original.receipt,data.receipt);
  assert.equal(record.dataset,hash(json(manifest)));
  assert.equal(record.membership,membership);
  assert.equal(games.length,rows.length*3);
  const inv=await read(ledger+'/scores.json');
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.id,record.collection);
  assert.equal(inv.binding.dataset,record.dataset);
  assert.equal(inv.binding.receipt,manifest.receipt);
  assert.deepEqual(inv.binding.protocols,await configs());
  assert.equal(inv.stage,'collection');
  phase='tag positions';
  const invalid=await checkAlignment(games,data);
  const {quality}=await read('data/calibration.json');
  let i=0;
  const pending=[];
  for(const role of ['fit','cal']){
    phase=role+' scores';
    const path=ledger+'/'+role+'-nodes19.json.gz';
    assert.equal(inv.files[path].sha256,record.artifacts[path]);
    const entries=await artifact(path,inv.files[path]);
    assert.equal(entries.length,manifest.files[role].games);
    const before=Date.now();
    for(const [signature,packed] of entries){
      const g=games[i],color=side(g),index=Math.floor(i/3),r=rows[index],j=i%3;
      assert.equal(signature,digest(g));
      assert(g.sourceMonth===month&&g.role===role&&g.role===r.role&&g.sample===r.sample);
      assert(g.weight===r.weight&&rating(g)===r.gameY[j]);
      const {moves,pairs}=observations(Chess,g.moves,packed,color,quality);
      for(const [ply,pair] of pairs.entries())if(!pair)assert.equal(packed[ply],null);
      assert.equal(moves.length,g.decisionCounts[color]);
      assert.deepEqual(measures(moves),r.q[j]);
      pending.push(timed(g.clock,g.moves.length,color,g.timeControl,moves,invalid[i]));
      if(j===2){
        r.time=history(pending);
        r.increment=g.timeControl.split('+')[1];
        r.extra=choice.summaries[index];
        pending.length=0;
      }
      if(++i===36){
        const seconds=(before-start)/1000+(Date.now()-before)*games.length/36000+600;
        console.log('Projected total seconds',Math.round(seconds));assert(seconds<5400);
      }
      if(i%5000===0)console.log('Verified games',i);
    }
    assert.equal(pending.length,0);
  }
  assert.equal(games.length,i);

  phase='fits and paired audits';
  const {fit,results}=develop(rows,prior,trees,choice,control);
  const [bytes,model]=pack(fit),raw=json(results);
  phase='final checks';
  assert.equal(revision,head());
  assert.deepEqual(code,await fingerprints(Object.keys(code)));
  const meta={stage,task,revision,code,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage,
    role:'June fit and calibration only',bootstrapSeed:322,calibrationSeed:344,
    receipt:hash(json(data.receipt)),collection:record.collection,dataset:record.dataset,membership,artifacts,
    node:process.version,platform:process.platform,cpu:os.cpus()[0].model,model,result:hash(raw),durationMs:Date.now()-start};
  assert(meta.durationMs<5400000);
  assert(bytes.length+Buffer.byteLength(raw+json(meta)+json(data.receipt))<64*2**20);
  await save('models.json.gz',bytes);await save('results.json',raw);await save('run.json',json(meta));
  console.log(out,meta.result,meta.durationMs);
}

main().catch(error=>{
  const trace=String(error.stack).split('\n').filter(l=>/^\s+at .*E349-.*mjs:\d+/.test(l)).slice(0,4);
  console.error('E349 stopped',phase,error.code||error.name,trace);
  process.exitCode=1;
});
