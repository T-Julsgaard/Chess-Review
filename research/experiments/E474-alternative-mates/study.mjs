import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {report as priorReport} from '../E473-mate-consequences/outcomes.mjs';
import {collect,report} from './analysis.mjs';

const self='research/experiments/E474-alternative-mates',root='research/runs/E474';
const prior='research/experiments/E473-mate-consequences',base='research/experiments/E472-additional-highs';
let phase='verification';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),1);
  const {data,verifyArtifact}=await permission('train');
  const parent=await matched(prior,'train','train',data.receipt);
  const original=await matched(base,'train','train',data.receipt);
  assert.equal(parent.original,original.result);
  for(const k of ['dataset','membership','collection','protocols'])assert.equal(parent[k],original[k]);
  const records=await fingerprints([base,prior].flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...parent.code,...await fingerprints(
    ['study.mjs','plan.md','replay.ps1','proof.mjs','analysis.mjs','study.test.mjs'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  const a=await readFile(root+'/held/main.json.gz'),b=await readFile(root+'/held/replay.json.gz');
  assert(a.equals(b)&&a.length===parent.evidence.bytes);
  const games=JSON.parse(verifyArtifact(a,parent.evidence,'E473/evidence.json.gz'));
  const check=priorReport(games,await read(base+'/train-results.json'));
  assert.equal(hash(json(check)),parent.result);
  phase='mate proofs';
  const proofs=await collect(parent,games,data,verifyArtifact);
  phase='report';
  const output=report(games,proofs);
  assert.equal(output.general.total.all.events,check.general.all.miss.events);
  for(const m of ['initial','added','low']){
    const v=check.general.byMarker[m].all.miss;
    assert.equal(output.general[m].all.events,v.events);
    assert.equal(output.general[m].first.events,v.n);
  }
  const plain=Buffer.from(JSON.stringify(proofs)),packed=gzipSync(plain);
  const evidence={sha256:hash(packed),uncompressedSha256:hash(plain),bytes:packed.length};
  assert(evidence.bytes<16*2**20);
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<2700000);
  const record={stage,revision,task:'train',role:'June legal alternative mates',original:parent.result,evidence,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt:hash(json(data.receipt)),source:parent.evidence,artifacts:parent.artifacts,
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    protocols:parent.protocols,engine:'legal proof only, archived SF19 comparator',seed:null,
    budget:50000,result:hash(json(output)),durationMs};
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
  console.error('E474 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
