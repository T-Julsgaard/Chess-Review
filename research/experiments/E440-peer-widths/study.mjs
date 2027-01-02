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
import {evaluate} from './widths.mjs';

const self='research/experiments/E440-peer-widths';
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
  const records=await fingerprints([parent,e381].flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...source.code,...await fingerprints(['study.mjs','plan.md','replay.ps1','widths.mjs','study.test.mjs'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  phase='verify held decisions';
  const root='research/runs/E440';
  const a=await readFile(root+'/held/main.json.gz'),b=await readFile(root+'/held/replay.json.gz');
  assert(a.equals(b)&&a.length===source.cache.bytes);
  const {players,details}=JSON.parse(verifyArtifact(a,source.cache,'E439/held.json.gz'));
  assert.equal(players.length,2317);assert.equal(details.length,6951);
  assert.equal(digest(players),original.observations);
  const paired=compare(players,'june');
  assert.deepEqual(paired,(await read(e381+'/train-results.json')).paired);
  const base=transition(players,details,paired,source.peerProof.support);
  assert.equal(hash(json(base)),source.result);
  phase='width analysis';
  const results=evaluate(players,details,base);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June peer widths',original:source.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:source.cache,observations:original.observations,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:381,result,durationMs};
  const out='research/runs/E440/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E440 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
