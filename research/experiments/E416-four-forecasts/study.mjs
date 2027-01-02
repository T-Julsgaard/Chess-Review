import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile} from 'node:fs/promises';
import {json,hash} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {report} from './limits.mjs';
import {admit} from './admit.mjs';

const self='research/experiments/E416-four-forecasts';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const own=['study.mjs','plan.md','admit.mjs','limits.mjs','study.test.mjs','replay.ps1'].map(f=>self+'/'+f);
  const {rows,prior,data,code,records,receipt,source}=await admit(revision,own,process.env.E416_CACHE);
  phase='agreement and monotonicity';
  const results=report(rows,prior);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June four forecasts',original:source.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:source.cache,features:source.features,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:source.seed,result,durationMs};
  const out='research/runs/E416/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E416 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
