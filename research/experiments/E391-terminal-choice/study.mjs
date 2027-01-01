import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {admit,choose,digest,phases,schedule} from './choice.mjs';
import {loaded,environment,study} from './source.mjs';
import {command} from './proof.mjs';
import {measure,report} from './metrics.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
const context=await loaded(revision,'train');
const {roots,cache,id,binding,cal,receipt,verifyArtifact,artifacts}=context;
const inv=await read(study+'/observations.json');
assert.deepEqual(inv.binding,binding);assert.equal(inv.id,id);
assert.deepEqual(inv.receipt,{...receipt,purpose:'collect'});
assert.equal(inv.session.revision,revision);
assert.equal(inv.binding.receipt,hash(json(inv.receipt)));
const file=study+'/searches.json.gz';
const blocks=JSON.parse(verifyArtifact(await readFile(file),inv.artifact,file));
assert.equal(blocks.length,inv.count);
assert(inv.artifact.bytes<=32*2**20);
let selected=roots,i=0,total=0;
const costs={};
for(const phase of phases){
  if(phase==='review'){
    selected=choose(roots,cache,cal.quality.outcome);
    assert.equal(inv.selection,digest(selected.map(r=>[r.key,r.choice])));
  }
  const {jobs,reused,needed,n,nodes}=schedule(phase,selected,cache);
  const proof=inv.summary[phase],pilot=new Set([...new Set(jobs.map(q=>q.index))].slice(0,2));
  assert.equal(proof.planned,jobs.length);assert.equal(proof.n,n);assert.equal(proof.nodes,nodes);
  assert.equal(proof.needed,needed);assert.equal(proof.reused,reused);
  let workerMs=0,pilotMs=0,pilotCount=0;
  for(const job of jobs){
    const block=blocks[i++];
    assert.deepEqual(block.signature,{id,phase,job});
    for(const k of ['cpu','node','platform'])assert.equal(block.environment[k],inv.session[k]);
    assert(Number.isSafeInteger(block.workerMs)&&block.workerMs>=0);
    admit(job,block.row,selected[job.index],cache);
    workerMs+=block.workerMs;
    if(pilot.has(job.index)){pilotMs+=block.workerMs;pilotCount++;}
  }
  assert.equal(proof.workerMs,workerMs);assert(workerMs<=1800000);total+=workerMs;
  assert.equal(proof.pilot,pilotCount);
  if(pilotCount){
    assert.equal(proof.projection.workerMs,pilotMs*(jobs.length/pilotCount));
    assert(proof.projection.workerMs<=1800000&&proof.projection.bytes<=32*2**20);
  }else assert.equal(proof.projection,null);
  costs[phase]={needed,reused,new:jobs.length,workerMs};
}
assert.equal(i,blocks.length);assert.equal(inv.costMs,total);
const observed=measure(context,selected);
const results={role:'synthetic terminal choice',costs,...report(observed,binding.missing)};
const bytes=json(results);
assert(Buffer.byteLength(bytes)<4*2**20);
await locked(binding.code,revision);
const meta={stage,revision,command:command(stage,revision),...environment(),binding,
  receipt:hash(json(receipt)),artifacts:{...artifacts,[file]:inv.artifact.sha256},
  inventory:hash(json(inv)),selection:inv.selection,evidence:digest(observed),result:hash(bytes),
  durationMs:Date.now()-start};
const out='research/runs/E391/'+stage;
await mkdir(out,{recursive:true});
for(const [k,value] of Object.entries({run:json(meta),results:bytes,receipt:json(receipt)}))
  await writeFile(out+'/'+k+'.json',value,{flag:'wx'});
console.log(out,meta.result,meta.durationMs,results.screen);
