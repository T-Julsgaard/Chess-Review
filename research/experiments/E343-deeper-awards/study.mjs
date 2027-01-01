import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {configuration} from '../E326-brilliant-verification/engine.mjs';
import {admit,depth,inheritedFiles} from './admission.mjs';
import {arms,affected,pilot,workClass} from './selection.mjs';
import {summarize,crossCheck} from './summary.mjs';

const study='research/experiments/E343-deeper-awards';
const [stage,revision]=process.argv.slice(2);
assert(['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
const start=Date.now(),limit=40*60*1000;
const elapsed=()=>Date.now()-start;
let phase='initialization';
function timeCheck() {
  if(elapsed()>limit) {
    console.error('E343 time limit reached',elapsed());
    throw Error('Time limit');
  }
}

async function main() {
  phase='source checks';
  const files=[...inheritedFiles(revision),
    ...['plan.md','selection.mjs','admission.mjs','summary.mjs','review.mjs','controls.test.mjs',
      'study.mjs','run.ps1'].map(name=>study+'/'+name),
    ...['plan.md','metrics.mjs','metrics.test.mjs','study.mjs','replay.ps1'].map(name=>depth+'/'+name),
    'research/experiments/E329-brilliant-depth/metrics.mjs',
    'research/experiments/E331-verification-cost/metrics.mjs',
    'research/experiments/E008-human-quality-curves/code/queries.mjs'];
  const code=await fingerprints(files);
  committed(code,revision);
  phase='guarded admission and retained evidence';
  const {items,cache,receipt,book,preliminary,provenance}=await admit(revision);
  const out='research/runs/E343/'+stage+'-'+start;
  await mkdir(out,{recursive:true});
  const save=(file,value)=>writeFile(out+'/'+file,value,{flag:'wx'});
  await save('receipt.json',json(receipt));
  Object.assign(code,await fingerprints(['data/calibration.json','data/book.json','ATTRIBUTIONS.md']));
  const jsdom=createRequire(import.meta.url)('jsdom/package.json').version;
  assert.equal(jsdom,(await read('package-lock.json')).packages['node_modules/jsdom'].version);
  const engine=await configuration();
  const {reviewer}=await import('./review.mjs');
  const harness=reviewer(book,cache,provenance.identity);
  const rows=new Array(items.length),groups={app:[],verify:[],recover:[]};
  const timing={pilot:[]};
  const run=async index=>{
    timeCheck();
    assert(!rows[index]);
    rows[index]=await harness.analyze(items[index]);
    timeCheck();
  };
  try {
    phase='routing';
    for(const [i,item] of items.entries()) {
      if(!affected(item)) await run(i);
      else groups[workClass(item,cache,harness.bookMatch(item))].push(i);
    }
    phase='pilot';
    timing.admissionAndRoutingMs=elapsed();
    timing.projected=timing.admissionAndRoutingMs;
    for(const {name,count,sample} of pilot(groups)) {
      const before=performance.now();
      for(const i of sample) await run(i);
      const ms=performance.now()-before;
      timing.pilot.push({name,count,n:sample.length,ms});
      timing.projected+=ms*count/sample.length;
    }
    await save('pilot.json',json(timing));
    console.log('E343 pilot',timing.pilot,'projected seconds',Math.round(timing.projected/1000));
    assert(timing.projected<=limit);
    phase='affected roots';
    for(const [i] of items.entries()) if(!rows[i]) await run(i);
  } finally {harness.close();}

  phase='coverage and summary';
  assert.equal(rows.filter(Boolean).length,items.length);
  const result=summarize(rows);
  crossCheck(result.groups,preliminary);
  const evidence=(map,predicate)=>[...new Set(rows.filter(predicate).map(r=>r.root))].sort().map(key=>{
    assert(map.has(key));
    return [key,map.get(key)];
  });
  const primary=evidence(cache.fresh,r=>r.status?.from.requested);
  const checks=evidence(cache.checks,r=>arms.some(k=>r.status?.[k].requested));
  const costs=a=>({distinct:a.length,reused:a.filter(([,v])=>v.source==='E334').length,
    new:a.filter(([,v])=>v.source==='E343').length});
  result.work={primary:costs(primary),checks:costs(checks),
    newRecoveries:primary.filter(([,p])=>p.source==='E343'&&p.value.recovered).length,
    overlappingLabels:rows.filter(r=>r.overlap).length};
  const [observations,proof]=pack({rows,primary,checks});
  assert(observations.length<16*2**20);
  assert.deepEqual(await fingerprints(Object.keys(code)),code);
  assert.deepEqual(await configuration(),engine);
  timeCheck();
  const record={stage,revision,code:hash(json(code)),command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision,
    role:result.role,receipt:hash(json(receipt)),provenance,proof,result:hash(json(result)),seed:333,
    workers:1,engine:{...engine,position:'standard start with full played history'},
    reusedBudgets:[20000,200000,1000000],node:process.version,platform:process.platform,
    arch:process.arch,jsdom,cpu:os.cpus()[0].model,timing,durationMs:elapsed(),peakKiB:process.resourceUsage().maxRSS};
  await save('code.json',json(code));
  await save('observations.json.gz',observations);
  await save('results.json',json(result));
  await save('run.json',json(record));
  const {all,under}=result.groups;
  console.log(out,record.result,'replayed',all.replayed,'of',all.decisions,
    'fixed',all.actual.fixed,'broke',all.actual.broke,'under-2000 net',under.actual.net,
    'new searches by protocol',result.work,'ms',record.durationMs);
}

try {await main();}
catch(error) {
  // Keep raw histories, observations and assignment data out of diagnostics.
  const where=String(error.stack).split('\n').filter(l=>/^\s+at .*E(?:343|33[234]|326)-.*mjs:\d+/.test(l)).slice(0,4);
  console.error('E343 aborted',phase,error.code||error.name,where);
  process.exitCode=1;
}
