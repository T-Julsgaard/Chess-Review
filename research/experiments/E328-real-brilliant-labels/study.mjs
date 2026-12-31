import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {admit} from './admission.mjs';
import {summarize} from './summary.mjs';

const study='research/experiments/E328-real-brilliant-labels';
const [stage,revision]=process.argv.slice(2);
assert(['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
const start=Date.now();
let phase='initialization';
const deadline=setTimeout(()=>{console.error('E328 exceeded 15 minutes',phase);process.exit(1);},900000);
deadline.unref();

async function main() {
  const library=execFileSync('git',['ls-tree','--full-tree','-r','--name-only',revision,'--','lib'],{encoding:'utf8'})
    .trim().split(/\r?\n/).filter(f=>f.endsWith('.js')||f.endsWith('.mjs'));
  assert(library.includes('lib/chess.js')&&library.includes('lib/calibrated-search.js'));
  const files=[
    ...['plan.md','admission.mjs','local.mjs','review.mjs','summary.mjs','controls.test.mjs','study.mjs','run.ps1']
      .map(f=>study+'/'+f),
    ...['engine.mjs','cases.mjs','review.mjs'].map(f=>'research/experiments/E326-brilliant-verification/'+f),
    'research/experiments/E323-brilliant-evasions/panel.mjs',
    'research/experiments/E323-brilliant-evasions/runtime.mjs',
    'research/experiments/E327-brilliant-offers/metrics.mjs',
    'research/experiments/E291-error-direction/base.mjs','research/experiments/E321-sf19-histories/panel.mjs',
    'research/experiments/E282-rating-models/compact.mjs','research/experiments/E282-rating-models/evidence.mjs',
    'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E289-beginner-validation/scores.mjs',
    'research/experiments/E284-high-ratings/source.mjs',
    'package.json','package-lock.json','analysis.js','tests/helpers/app.mjs','browser-compat.js',
    'flags.js','chesscom.js','gamecache.js','lichess.js','move-grades.js','engine/uci.js','engine/progress.js',
    'tools/calibration/engine.mjs','tools/calibration/io.mjs','tools/calibration/engine-host.cjs',...library
  ];
  phase='source checks';
  const code=await fingerprints(files);
  committed(code,revision);
  phase='admission';
  const {items,book,receipt,provenance}=await admit(revision);
  const out='research/runs/E328/'+stage+'-'+start;
  await mkdir(out,{recursive:true});
  const save=(file,value)=>writeFile(out+'/'+file,value,{flag:'wx'});
  await save('receipt.json',json(receipt));
  const dependencies=await fingerprints(['data/calibration.json','data/book.json','ATTRIBUTIONS.md']);
  Object.assign(code,dependencies);
  const jsdom=createRequire(import.meta.url)('jsdom/package.json').version;
  const lock=await read('package-lock.json');
  assert.equal(jsdom,lock.packages['node_modules/jsdom'].version);
  const {configuration}=await import('../E326-brilliant-verification/engine.mjs');
  const engine=await configuration();
  const {controls}=await import('../E326-brilliant-verification/cases.mjs');
  const {reviews}=await import('../E326-brilliant-verification/review.mjs');
  const {reviewers,priorControls}=await import('./review.mjs');
  phase='synthetic app checks';
  const priorChecks=priorControls();
  assert.equal(priorChecks,30);
  const controlHarness=reviews(),pilot=[];
  try {
    for(const fixture of controls) pilot.push(await controlHarness.analyze(fixture));
  } finally {controlHarness.close();}
  assert.deepEqual(pilot.map(r=>r.base.final),['brilliant','best']);
  console.log('E328 synthetic checks passed, starting 22 focal decisions');
  phase='selected decisions';
  const harness=reviewers(book),rows=[];
  try {
    for(const item of items) rows.push(await harness.analyze(item));
  } finally {harness.close();}
  phase='result checks';
  const results=summarize(rows);
  assert.deepEqual(await fingerprints(Object.keys(code)),code);
  assert.deepEqual(await configuration(),engine);
  const [observations,proof]=pack(rows);
  assert(observations.length<5*2**20);
  const record={stage,revision,code:hash(json(code)),command:'node '+study+'/study.mjs '+stage+' '+revision,
    role:results.role,provenance,receipt:hash(json(receipt)),priorChecks,controls:hash(json(pilot)),
    proof,result:hash(json(results)),seed:null,workers:1,engine:{...engine,position:'standard start with full played history'},
    node:process.version,platform:process.platform,arch:process.arch,jsdom,cpu:os.cpus()[0].model,
    durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
  await save('code.json',json(code));
  await save('observations.json.gz',observations);
  await save('results.json',json(results));
  await save('run.json',json(record));
  console.log(out,record.result,'Brilliant removals',results.primary,'of',rows.length,
    'new primary searches',results.all.primarySearches,'verification requests',results.all.checks,'ms',record.durationMs);
}

try {await main();}
catch(error) {
  // Avoid disclosing game evidence in assertion text or parser messages.
  const where=String(error.stack).split('\n').filter(l=>/^\s+at .*E32[678]-.*mjs:\d+/.test(l)).slice(0,4);
  console.error('E328 aborted',phase,error.code||error.name,where);
  process.exitCode=1;
} finally {clearTimeout(deadline);}
