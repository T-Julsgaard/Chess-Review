import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {report as mates} from '../E474-alternative-mates/analysis.mjs';
import {evaluate as replay} from '../E480-search-warnings/warnings.mjs';
import {evaluate} from '../E481-cost-of-material/material.mjs';
import {reconstruct} from '../E482-longer-mates/jobs.mjs';
import {collectCases} from '../E483-deeper-material/panel.mjs';
import {report} from '../E483-deeper-material/measure.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {gzipSync} from 'node:zlib';
import {collect,validateProofs} from './exposure.mjs';
import {measure} from './cost.mjs';

const self='research/experiments/E484-material-warning',root='research/runs/E484';
const paths=["research/experiments/E473-mate-consequences","research/experiments/E474-alternative-mates","research/experiments/E479-supported-switch","research/experiments/E480-search-warnings","research/experiments/E481-cost-of-material","research/experiments/E483-deeper-material"];
let phase='verification';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),1);
  const {data,verifyArtifact}=await permission('train');
  const sources=[];
  for(const d of paths)sources.push(await matched(d,'train','train',data.receipt));
  const [legal,proof,switches,parent,material,deep]=sources;
  assert.equal(deep.original,material.result);
  assert.deepEqual(deep.masks,material.evidence);
  assert.equal(material.original,parent.result);
  assert.deepEqual(material.warnings,parent.evidence);
  assert.equal(parent.original,switches.result);
  assert.deepEqual(parent.games,legal.evidence);
  assert.deepEqual(parent.proofs,proof.evidence);
  assert.equal(proof.original,legal.result);
  for(const src of sources)for(const k of ['dataset','membership','collection','protocols'])assert.equal(src[k],parent[k]);
  const records=await fingerprints(paths.flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...deep.code,...await fingerprints(
    ['study.mjs','plan.md','replay.ps1','exposure.mjs','cost.mjs','study.test.mjs'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  async function get(name,entry){
    const base=root+'/held/'+name+'-';
    const a=await readFile(base+'main.json.gz'),b=await readFile(base+'replay.json.gz');
    assert(a.equals(b)&&a.length===entry.bytes);
    return JSON.parse(verifyArtifact(a,entry,name+'.json.gz'));
  }
  phase='verify paired inputs';
  const games=await get('games',legal.evidence),proofs=await get('proofs',proof.evidence);
  const rows=await get('warnings',parent.evidence);
  assert.equal(rows.length,9795);
  assert.equal(hash(json(mates(games,proofs))),proof.result);
  const original=replay(rows,await read(paths[2]+'/train-results.json'));
  assert.equal(hash(json(original)),parent.result);
  phase='material evidence';
  const masks=await get('masks',material.evidence);
  reconstruct(rows,games,proofs,masks);
  const baseline=evaluate(rows,original);
  assert.equal(hash(json(baseline)),material.result);
  phase='verify original selection';
  const {Chess}=await import(pinned('lib/chess.js'));
  const {cases,queries}=await collectCases(Chess,rows,baseline,parent,data,verifyArtifact);
  assert.equal(digest([cases,queries]),deep.selection);
  phase='decision-only exposure';
  const exposures=await collect(Chess,rows,parent,data,verifyArtifact);
  const plain=Buffer.from(JSON.stringify(exposures)),packed=gzipSync(plain);
  phase='attach verified results';
  const results=await get('deep',deep.proof);
  await validateProofs(queries,results,deep.configs,Chess);
  const previous=report(cases,results);
  assert.equal(hash(json(previous)),deep.result);
  const output=measure(rows,original,cases,queries,results,previous);
  const evidence={sha256:hash(packed),uncompressedSha256:hash(plain),bytes:packed.length};
  assert(evidence.bytes<64*2**20);
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<3600000);
  const record={stage,revision,task:'train',role:'June material warning',original:deep.result,deep:deep.proof,masks:material.evidence,evidence,artifacts:parent.artifacts,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt:hash(json(data.receipt)),warnings:parent.evidence,games:legal.evidence,proofs:proof.evidence,
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    protocols:parent.protocols,engine:'saved E480 and E483 observations only',seed:484,bootstrap:5000,
    result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  await writeFile(out+'/evidence.json.gz',packed,{flag:'wx'});
  console.log(out,record.result,durationMs,evidence.bytes);
}
run().catch(error=>{
  console.error('E484 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
