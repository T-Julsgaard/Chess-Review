import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {report} from './contrast.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {checkPair} from '../E378-grid-bound/study.mjs';
import {admit} from '../E416-four-forecasts/admit.mjs';

const self='research/experiments/E496-clock-contrast';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const own=['study.mjs','plan.md','contrast.mjs','study.test.mjs','replay.ps1'].map(f=>self+'/'+f);
  const parent='research/experiments/E418-switch-benefit';
  own.push('research/experiments/E416-four-forecasts/admit.mjs');
  const {rows,prior,data,code,records,receipt,source}=await admit(revision,own,process.env.E496_CACHE);
  phase='confirm the matched decision archive';
  let last;
  for(const name of ['E418-switch-benefit','E489-training-stability','E490-supported-reductions',
    'E491-matched-forecasts']){
    const paths=['','-replay','-results'].map(s=>parent.replace('E418-switch-benefit',name)+'/train'+s+'.json');
    const current=await fingerprints(paths);
    const ref=await read(paths[0]);
    checkPair(ref,await read(paths[1]),receipt,'train',current[paths[2]]);
    for(const k of ['dataset','membership','collection'])assert.equal(source[k],ref[k]);
    if(last){
      assert.equal(ref.original,last.result);
      if(name.startsWith('E49')){
        assert.deepEqual(ref.cache,last.cache);
        assert.equal(ref.features,last.features);
        assert.deepEqual(ref.sourceCache,source.cache);
      }
    }
    for(const p of Object.keys(last?.code??source.code))assert.equal(ref.code[p],(last??source).code[p]);
    for(const p of Object.keys(records)){
      if(name.startsWith('E49')||/\/E(415|418)-/.test(p))assert.equal(ref.records[p],records[p]);
    }
    await locked(ref.code,ref.revision);
    Object.assign(code,ref.code);
    Object.assign(records,current);
    last=ref;
  }
  await locked(code,revision);await locked(records,revision);
  const {verifyArtifact}=await permission('train');
  const bytesIn=await readFile(process.env.E496_DECISIONS);
  assert.equal(bytesIn.length,last.cache.bytes);
  const archive=JSON.parse(verifyArtifact(bytesIn,last.cache,'E489/held.json.gz'));
  assert.equal(digest(archive),last.features);
  assert.equal(archive.clock.length,rows.length);
  assert(archive.clock.every(v=>typeof v==='boolean'));
  assert.deepEqual(archive.held.map(({decision,...raw})=>{assert(decision);return raw;}),rows);
  phase='reproduce decisions';
  const base=await read(parent+'/train-results.json');
  assert.equal(hash(json(base)),records[parent+'/train-results.json']);
  assert.equal(base.input,digest(archive.held));
  const paths=['','-replay','-results'].map(s=>'research/experiments/E493-step-benefit/train'+s+'.json');
  const current=await fingerprints(paths);
  const ref=await read(paths[0]);
  checkPair(ref,await read(paths[1]),receipt,'train',current[paths[2]]);
  for(const k of ['dataset','membership','collection','features','cache','sourceCache'])
    assert.deepEqual(ref[k],last[k]);
  assert.equal(ref.original,records[parent+'/train-results.json']);
  assert.deepEqual(ref.records,records);
  await locked(ref.code,ref.revision);
  Object.assign(code,ref.code);
  Object.assign(records,current);
  await locked(code,revision);
  const ordered=paths.map(p=>p.replace('E493-step-benefit','E494-step-reach'));
  const evidence=await fingerprints(ordered);
  const reach=await read(ordered[0]);
  checkPair(reach,await read(ordered[1]),receipt,'train',evidence[ordered[2]]);
  for(const k of ['dataset','membership','collection','features','cache','sourceCache'])
    assert.deepEqual(reach[k],last[k]);
  assert.equal(reach.original,ref.result);
  assert.deepEqual(reach.records,records);
  await locked(reach.code,reach.revision);
  Object.assign(code,reach.code);
  Object.assign(records,evidence);
  await locked(code,revision);
  phase='signed clock contrast';
  const results=report(archive,prior,base,ref.result,reach.result);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June clock contrast',original:reach.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:last.cache,sourceCache:source.cache,features:last.features,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:{bootstrap:322,comparisons:496},result,durationMs};
  const out='research/runs/E496/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E496 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
