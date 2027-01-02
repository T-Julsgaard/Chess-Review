import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {compare} from '../E381-peer-tails/effects.mjs';
import {transition} from '../E439-peer-transition/transition.mjs';
import {evaluate} from '../E440-peer-widths/widths.mjs';
import {recovery} from '../E441-severe-recovery/severe.mjs';
import {diagnose} from './patterns.mjs';

const self='research/experiments/E442-loss-patterns';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const parent='research/experiments/E439-peer-transition',e381='research/experiments/E381-peer-tails';
  const {data,verifyArtifact}=await permission('train');
  const receipt=hash(json(data.receipt));
  const source=await matched(parent,'train','train',data.receipt);
  const original=await matched(e381,'train','train',data.receipt);
  assert.equal(source.original,original.result);
  for(const k of ['observations','membership','dataset','collection','receipt','protocols'])
    assert.equal(source[k],original[k]);
  assert.deepEqual(source.peerProof,original.peerProof);
  const before='research/experiments/E440-peer-widths',severe='research/experiments/E441-severe-recovery';
  const width=await matched(before,'train','train',data.receipt);
  const previous=await matched(severe,'train','train',data.receipt);
  assert.equal(width.original,source.result);assert.equal(previous.original,width.result);
  assert.equal(previous.observations,source.observations);
  for(const k of ['membership','receipt','dataset','collection','protocols'])assert.equal(previous[k],source[k]);
  const records=await fingerprints([severe,before,parent,e381].flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...previous.code,...await fingerprints(['study.mjs','plan.md','replay.ps1','patterns.mjs','study.test.mjs'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  phase='verify held decisions';
  const root='research/runs/E442';
  const a=await readFile(root+'/held/main.json.gz'),b=await readFile(root+'/held/replay.json.gz');
  assert(a.equals(b)&&a.length===previous.cache.bytes);
  const {players,details,profiles}=JSON.parse(verifyArtifact(a,previous.cache,'E441/held.json.gz'));
  assert.equal(players.length,2317);assert.equal(details.length,6951);
  assert.equal(digest(players),original.observations);
  const paired=compare(players,'june');
  assert.deepEqual(paired,(await read(e381+'/train-results.json')).paired);
  const base=transition(players,details,paired,source.peerProof.support);
  assert.equal(hash(json(base)),source.result);
  phase='width analysis';
  const control=evaluate(players,details,base);
  assert.equal(hash(json(control)),width.result);
  assert.equal(profiles.length,details.length);
  phase='check recovery';
  const proof=recovery(players,details,profiles,control);
  assert.equal(hash(json(proof)),previous.result);
  phase='new comparison';
  const results=diagnose(players,details,profiles,proof);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June loss patterns',original:previous.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:previous.cache,observations:original.observations,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:381,result,durationMs};
  const out='research/runs/E442/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E442 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
