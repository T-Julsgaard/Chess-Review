import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {mkdir,readFile} from 'node:fs/promises';
import os from 'node:os';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {atomic,digest} from '../E282-rating-models/evidence.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {configuration} from '../E326-brilliant-verification/engine.mjs';
import {id} from '../E343-deeper-awards/selection.mjs';
import {source,dependencies,book,archive} from '../E351-july-awards/admission.mjs';
import {budgets,enginePath,preliminary,completed} from '../E351-july-awards/metrics.mjs';
import {search,workers} from '../E351-july-awards/search.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {awards} from './awards.mjs';
import {durations,exits} from './verify.mjs';

const revision='c4c1b959b6c408bb34618f09d3e18a791677d013';
const expected='d343cc3b4b1549757ea0f787dfc7d70fe8180e304a751a94a4eb9da31ea3d062';
const study='research/experiments/E365-extended-verification';
const [stage,amendment,...extra]=process.argv.slice(2);
assert(!extra.length&&['main','replay'].includes(stage));
assert.match(amendment,/^[0-9a-f]{40}$/);
const files=['study.mjs','verify.mjs','awards.mjs','plan.md','controls.test.mjs','run.ps1','audit.mjs'].map(k=>study+'/'+k);
const start=Date.now(),out='research/runs/E365/'+stage;
const save=async(name,value)=>{
  const path=out+'/'+name;
  if(existsSync(path))assert.equal(hash(await readFile(path)),hash(value));
  else await atomic(path,value);
};
const command='node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+amendment;
const check=()=>{if(existsSync('../state.txt')&&readFileSync('../state.txt','utf8').trim()==='pause')
  throw Error('Paused at safe boundary');};
const elapsed=()=>Date.now()-start;
let step='initialization';
async function run(){
  await mkdir(out,{recursive:true});
  check();
  const code=await dependencies(revision);
  const updated=await fingerprints(files);
  committed(updated,amendment);
  await save('extension.json',json(updated));
  step='admission';
  const base=await source(false);
  const {receipt,provenance,verifyArtifact}=base;
  const configs=await Promise.all(budgets.map(value=>engineConfig(enginePath,{kind:'nodes',value})));
  const engine=await configuration();
  const jsdom=createRequire(import.meta.url)('jsdom/package.json').version;
  assert.equal(jsdom,(await read('package-lock.json')).packages['node_modules/jsdom'].version);
  const identity={revision,provenance,code:hash(json(code)),configs,engine,jsdom,workers,
    node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model};
  const verify=async()=>{
    assert.deepEqual(await dependencies(revision),code);
    assert.deepEqual(await fingerprints(files),updated);
    assert.deepEqual(await configuration(),engine);
    for(const c of configs)assert.deepEqual(await engineConfig(enginePath,c.budget),c);
  };
  await save('receipt.json',json(receipt));
  await save('code.json',json(code));
  step='selection and prior checks';
  const reg=await read(out+'/registration.json'),{proof,summary,...registered}=reg;
  assert.equal(hash(json(reg)),expected);
  assert.deepEqual(identity,registered);
  const cases=out+'/cases.json.gz';
  const records=JSON.parse(verifyArtifact(await readFile(cases),proof,cases));
  assert.equal(records.length,summary.selected);
  assert.equal(digest(records.map(id)),summary.order);
  const epd=await book(revision);
  const old=await archive(revision,receipt,verifyArtifact,configs,engine);
  const binding={stage,registration:expected,prior:old.artifacts,identity:old.identity};
  await save('binding.json',json(binding));
  const bound=digest(binding);
  step='deeper comparisons';
  const deep=await search({records,games:base.games,entries:base.entries,configs,old,out,bound,check});
  const pre=preliminary(deep.rows,summary.games,summary.baseline);
  const [deeper,depthProof]=pack(deep.rows);
  await save('deeper.json.gz',deeper);
  step='application verification';
  const app=await awards({items:deep.items,old,out,bound,book:epd,check});
  assert.equal(app.proof.rows.length,906);
  const result=completed(app.proof.rows,pre);
  const [observations,appProof]=pack(app.proof);
  const {cost,correctedCost,...screen}=pre;
  const work={cost,correctedCost,search:deep.work,application:app.work};
  const results={...result,preliminary:screen};
  const record={...identity,...binding,command,amendment,extension:hash(json(updated)),
    operationMs:{options:15000,recovery:15000,verification:60000},role:result.final.role,seed:333,
    screen:hash(json(screen)),final:hash(json(result.final)),
    receipt:hash(json(receipt)),depthProof,appProof,cost:hash(json(work)),result:hash(json(results))};
  await verify();
  assert(observations.length+deeper.length+proof.bytes<64*2**20);
  await save('observations.json.gz',observations);
  await save('cost.json',json(work));
  await save('results.json',json(results));
  await atomic(out+'/timing.json',json({stage,durationMs:elapsed(),deep:deep.timing,app:app.timing,
    freshVerifications:durations.length,over15s:durations.filter(ms=>ms>=15000).length,
    maxVerificationMs:Math.max(0,...durations),maxExitMs:Math.max(0,...exits),
    peakKiB:process.resourceUsage().maxRSS}));
  await save('run.json',json(record));
  const a=result.final.groups.all.actual;
  console.log(stage,'fixed',a.fixed,'broke',a.broke,'net',a.net,'ms',elapsed());
}
try{await run();}
catch(e){
  const where=String(e.stack).split('\n').filter(l=>/^\s+at .*\.mjs:\d+/.test(l)).slice(0,5);
  console.error('E365 stopped',step,e.code||e.name,where);
  process.exitCode=1;
}
