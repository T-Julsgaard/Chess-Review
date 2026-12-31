import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import os from 'node:os';
import {permission} from '../E284-high-ratings/source.mjs';
import {fingerprints,hash,json,revision as historical} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';

const study='research/experiments/E326-brilliant-verification';
const [stage,revision]=process.argv.slice(2);
assert(['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
const base='9b1cdaa06ed0baa1d249b31cace75b484727d433';
const deps=execFileSync('git',['ls-tree','-r','--name-only',revision,'--','lib'],{encoding:'utf8'})
  .trim().split(/\r?\n/).filter(f=>f.endsWith('.js')||f.endsWith('.mjs'));
const frozenPanel=['panel.mjs','runtime.mjs'].map(k=>'research/experiments/E323-brilliant-evasions/'+k);
const files=['package.json','package-lock.json','analysis.js','data/calibration.json',
  'tests/helpers/app.mjs','browser-compat.js','flags.js','chesscom.js','gamecache.js','lichess.js',
  'move-grades.js','engine/uci.js','engine/progress.js',
  'tools/calibration/engine.mjs','tools/calibration/io.mjs','tools/calibration/engine-host.cjs',
  'research/experiments/E281-paired-accuracy/panel.mjs',
  'research/experiments/E282-rating-models/compact.mjs',
  'research/experiments/E284-high-ratings/source.mjs',...frozenPanel,...deps,
  ...['plan.md','controls.test.mjs','cases.mjs','engine.mjs','review.mjs','summary.mjs','study.mjs','run.ps1']
    .map(name=>study+'/'+name)];
const start=Date.now(),out='research/runs/E326/'+stage;
const controlRows=[],rows=[];
let phase='initialization';
const save=(name,value)=>writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});

async function main() {
  await mkdir(out,{recursive:true});
  phase='procedural admission';
  const {data}=await permission('inspect',false);
  await save('receipt',data.receipt);
  phase='source checks';
  const code=await fingerprints(files);
  committed(code,revision);
  committed(await fingerprints([...frozenPanel,'analysis.js','lib/chess.js']),base);
  assert.equal(code['data/calibration.json'],'22366593977f4f910c060050ec2c6757b74c002924f8bc33cb8ee78792b55781');
  const jsdom=createRequire(import.meta.url)('jsdom/package.json').version;
  const lock=JSON.parse(await readFile('package-lock.json','utf8'));
  assert.equal(jsdom,lock.packages['node_modules/jsdom'].version);
  const {configuration}=await import('./engine.mjs');
  const engine=await configuration();
  const {controls,panel}=await import('./cases.mjs');
  const {summarize}=await import('./summary.mjs');
  const {reviews}=await import('./review.mjs');
  const harness=reviews();
  let pilot,inputs;
  try {
    const t=Date.now();
    for(const item of controls) {
      phase='control '+item.id;
      controlRows.push(await harness.analyze(item));
    }
    const durationMs=Date.now()-t;
    pilot={n:controlRows.length,durationMs,projectedMs:Math.round(128*durationMs/controlRows.length)};
    console.log('Disjoint SF19 controls passed',pilot,'including fresh verification workers');
    phase='regenerate registered synthetic panel';
    inputs=panel();
    for(const item of inputs) {
      phase='configuration '+item.id+' '+item.orientation;
      rows.push(await harness.analyze(item));
      if(rows.length%32===0) console.log(stage,rows.length,'of',inputs.length,Date.now()-start,'ms');
    }
  } finally {harness.close();}
  phase='result checks';
  const results=summarize(rows);
  const identities=new Set([...controlRows,...rows].map(r=>r.identity));
  assert.equal(identities.size,1);
  assert.deepEqual(await fingerprints(files),code);
  assert.deepEqual(await configuration(),engine);
  const observations={controls:controlRows,rows};
  const run={stage,revision,command:'node '+study+'/study.mjs '+stage+' '+revision,
    role:results.role,source:'E323 authored positions and two synthetic GAME-QUALITY controls',
    frozenPanel:base,games:0,seed:null,workers:1,historicalPermission:historical,
    receipt:hash(json(data.receipt)),inputs:hash(json({controls,inputs})),code:hash(json(code)),
    observations:hash(json(observations)),result:hash(json(results)),engine,identity:[...identities][0],
    node:process.version,jsdom,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model,
    pilot,durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
  for(const [name,value] of Object.entries({run,results,observations,code})) await save(name,value);
  console.log(stage,'primary',results.primaryConfigurations,'guardrails',results.guardrails,
    'workload',results.workload,'duration ms',run.durationMs,run.result);
}
try {await main();}
catch(error) {
  await save('abort',{phase,revision,stage,error:String(error.message),controls:controlRows,rows});
  console.error('E326 aborted',phase,error);
  process.exitCode=1;
}
