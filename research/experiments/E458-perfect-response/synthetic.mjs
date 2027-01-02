import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {admit,choose,digest,phases,schedule} from '../E391-terminal-choice/choice.mjs';
import {loaded,study} from '../E391-terminal-choice/source.mjs';
import {paired} from '../E391-terminal-choice/proof.mjs';
import {measure,report} from '../E391-terminal-choice/metrics.mjs';


export async function replaySynthetic(admission,freeze){
  const files=['train','train-replay','train-receipt','train-results','observations'].map(k=>study+'/'+k+'.json');
  await locked(await fingerprints(files),freeze);
  const [main,replay,permit,resultsFile]=await Promise.all(files.slice(0,4).map(read));
  const {revision}=main;
  const entry=r=>({run:Buffer.from(json(r)),receipt:Buffer.from(json(permit)),results:Buffer.from(json(resultsFile))});
  const proof=paired(entry(main),entry(replay),revision);
  assert.deepEqual(permit,admission);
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
  assert.deepEqual(main.binding,binding);
  assert.equal(main.inventory,hash(json(inv)));
  assert.equal(main.selection,inv.selection);
  assert.equal(proof.evidence,digest(observed));
  assert.equal(proof.result,hash(bytes));
  assert.deepEqual(main.artifacts,{...artifacts,[file]:inv.artifact.sha256});
  return {files,observed,context,selected,artifacts:main.artifacts,bound:{revision,selection:inv.selection,...proof}};
}
