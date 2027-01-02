import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {gzipSync} from 'node:zlib';
import {missing} from '../E447-missing-comparisons/missing.mjs';
import {build} from './replay.mjs';
import {report} from './feedback.mjs';

const self='research/experiments/E448-early-feedback';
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
  const cross='research/experiments/E443-peer-crossfit';
  const fit=await matched(cross,'train','train',data.receipt);
  for(const k of ['receipt','dataset','collection','protocols','original'])assert.equal(source[k],fit[k]);
  assert.equal(fit.provenance['E441-severe-recovery'],previous.result);
  assert.equal(fit.membership,source.peerProof.membership);
  const parentVolume='research/experiments/E444-judged-volume';
  const volume=await matched(parentVolume,'train','train',data.receipt);
  assert.equal(volume.original,fit.result);
  assert.equal(volume.calibration,previous.result);
  const comparison='research/experiments/E445-contested-order';
  const study=await matched(comparison,'train','train',data.receipt);
  assert.equal(study.original,volume.result);
  const ordering='research/experiments/E446-within-player-order';
  const base=await matched(ordering,'train','train',data.receipt);
  assert.equal(base.original,study.result);
  const diagnostic='research/experiments/E447-missing-comparisons';
  const previousAudit=await matched(diagnostic,'train','train',data.receipt);
  assert.equal(previousAudit.original,base.result);
  const records=await fingerprints([diagnostic,ordering,comparison,parentVolume,cross,severe,before,parent,e381].flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...previousAudit.code,...await fingerprints(['study.mjs','plan.md','replay.ps1','replay.mjs','feedback.mjs','study.test.mjs'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  phase='verify held decisions';
  const root='research/runs/E448';
  const a=await readFile(root+'/held/main.json.gz'),b=await readFile(root+'/held/replay.json.gz');
  assert(a.equals(b)&&a.length===previous.cache.bytes);
  const {players,details,profiles}=JSON.parse(verifyArtifact(a,previous.cache,'E441/held.json.gz'));
  assert.equal(players.length,2317);assert.equal(details.length,6951);
  assert.equal(digest(players),original.observations);
  assert.equal(profiles.length,details.length);
  const c=await readFile(root+'/held/fit-main.json.gz'),d=await readFile(root+'/held/fit-replay.json.gz');
  assert(c.equals(d)&&c.length===fit.cache.bytes);
  const sample=JSON.parse(verifyArtifact(c,fit.cache,'E443/held.json.gz'));
  assert.equal(sample.players.length,10445);assert.equal(sample.details.length,31335);
  assert.equal(digest(sample.players),fit.observations);
  phase='check E447 support counts';
  const earlier=await read(ordering+'/train-results.json');
  const controls=missing({players,profiles},sample,earlier.samples);
  assert.equal(hash(json(controls)),previousAudit.result);
  phase='replay unsupported games';
  const {output,artifacts}=await build({data,verifyArtifact},{players,profiles,parent:previous},{...sample,parent:fit});
  phase='localize early losses';
  const results=report(output,controls.samples);
  const raw=Buffer.from(JSON.stringify(output)),compressed=gzipSync(raw);
  const events={bytes:compressed.length,sha256:hash(compressed),uncompressedSha256:hash(raw)};
  assert(events.bytes<16*2**20);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June early feedback',events,artifacts,original:previousAudit.result,fit:fit.result,calibration:previous.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:previous.cache,observations:original.observations,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:[448,548,648],bootstrap:5000,protocols:source.protocols,fitMembership:fit.membership,fitCache:fit.cache,result,durationMs};
  const out='research/runs/E448/'+stage;
  await mkdir(out,{recursive:true});
  await writeFile(out+'/events.json.gz',compressed,{flag:'wx'});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E448 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
