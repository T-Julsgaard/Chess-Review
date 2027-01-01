import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {mkdir,readFile} from 'node:fs/promises';
import os from 'node:os';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {atomic,digest} from '../E282-rating-models/evidence.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {configuration} from '../E326-brilliant-verification/engine.mjs';
import {id} from '../E343-deeper-awards/selection.mjs';
import {study,source,select,dependencies,book,archive} from './admission.mjs';
import {budgets,enginePath,preliminary,completed} from './metrics.mjs';
import {search,awards,workers} from './search.mjs';

const [phase,stage,revision,expected]=process.argv.slice(2);
assert(['register','run'].includes(phase)&&['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
if(phase==='run')assert.match(expected,/^[0-9a-f]{64}$/);
const start=Date.now(),out='research/runs/E351/'+stage;
const save=async(name,value)=>{
  const path=out+'/'+name;
  if(existsSync(path))assert.equal(hash(await readFile(path)),hash(value));
  else await atomic(path,value);
};
const command='node --max-old-space-size=6144 '+study+'/study.mjs '+[phase,stage,revision,expected].filter(Boolean).join(' ');
const check=()=>{if(existsSync('../state.txt')&&readFileSync('../state.txt','utf8').trim()==='pause')
  throw Error('Paused at safe boundary');};
const elapsed=()=>Date.now()-start;
let step='initialization';
async function run(){
  await mkdir(out,{recursive:true});
  check();
  const code=await dependencies(revision);
  step='admission';
  const base=await source(phase==='register');
  const {receipt,provenance,verifyArtifact}=base;
  const configs=await Promise.all(budgets.map(value=>engineConfig(enginePath,{kind:'nodes',value})));
  const engine=await configuration();
  const jsdom=createRequire(import.meta.url)('jsdom/package.json').version;
  assert.equal(jsdom,(await read('package-lock.json')).packages['node_modules/jsdom'].version);
  const identity={revision,provenance,code:hash(json(code)),configs,engine,jsdom,workers,
    node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model};
  const verify=async()=>{
    assert.deepEqual(await dependencies(revision),code);
    assert.deepEqual(await configuration(),engine);
    for(const c of configs)assert.deepEqual(await engineConfig(enginePath,c.budget),c);
  };
  await save('receipt.json',json(receipt));
  await save('code.json',json(code));
  if(phase==='register'){
    step='first-game registration';
    const {records,summary}=await select(base);
    const [bytes,proof]=pack(records);
    assert(bytes.length<16*2**20);
    const registration={...identity,summary,proof};
    await verify();assert(elapsed()<=5400000);
    await save('cases.json.gz',bytes);
    await save('registration.json',json(registration));
    await atomic(out+'/registration-run.json',json({stage,revision,command,durationMs:elapsed(),
      peakKiB:process.resourceUsage().maxRSS,registration:hash(json(registration))}));
    console.log('Registered',stage,summary.games,'first games,',summary.selected,'decisions, ms',elapsed());
    return;
  }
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
  const result=completed(app.proof.rows,pre);
  const [observations,appProof]=pack(app.proof);
  const {cost,correctedCost,...screen}=pre;
  const work={cost,correctedCost,search:deep.work,application:app.work};
  const results={...result,preliminary:screen};
  const record={...identity,...binding,command,role:result.final.role,seed:333,
    screen:hash(json(screen)),final:hash(json(result.final)),
    receipt:hash(json(receipt)),depthProof,appProof,cost:hash(json(work)),result:hash(json(results))};
  await verify();
  assert(observations.length+deeper.length+proof.bytes<64*2**20);
  await save('observations.json.gz',observations);
  await save('cost.json',json(work));
  await save('results.json',json(results));
  await atomic(out+'/timing.json',json({stage,durationMs:elapsed(),deep:deep.timing,app:app.timing,
    peakKiB:process.resourceUsage().maxRSS}));
  await save('run.json',json(record));
  const a=result.final.groups.all.actual;
  console.log(stage,'fixed',a.fixed,'broke',a.broke,'net',a.net,'ms',elapsed());
}
try{await run();}
catch(e){
  const where=String(e.stack).split('\n').filter(l=>/^\s+at .*\.mjs:\d+/.test(l)).slice(0,5);
  console.error('E351 stopped',step,e.code||e.name,where);
  process.exitCode=1;
}
