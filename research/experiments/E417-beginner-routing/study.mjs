import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {report} from './route.mjs';
import {report as previous} from '../E416-four-forecasts/limits.mjs';
import {checkPair} from '../E378-grid-bound/study.mjs';
import {admit} from '../E416-four-forecasts/admit.mjs';

const self='research/experiments/E417-beginner-routing';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const own=['study.mjs','plan.md','route.mjs','study.test.mjs','replay.ps1'].map(f=>self+'/'+f);
  const parent='research/experiments/E416-four-forecasts';
  own.push(parent+'/admit.mjs',parent+'/limits.mjs');
  const {rows,prior,data,code,records,receipt,source}=await admit(revision,own,process.env.E417_CACHE);
  phase='check agreement';
  const paths=['','-replay','-results'].map(s=>parent+'/train'+s+'.json');
  Object.assign(records,await fingerprints(paths));
  const baseline=await read(paths[0]);
  checkPair(baseline,await read(paths[1]),receipt,'train',records[paths[2]]);
  await locked(baseline.code,baseline.revision);
  assert.equal(baseline.original,source.result);
  assert.equal(hash(json(previous(rows,prior))),baseline.result);
  phase='restricted and hybrid';
  const results=report(rows,prior);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June beginner routing',original:baseline.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:source.cache,features:source.features,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:source.seed,result,durationMs};
  const out='research/runs/E417/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E417 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
