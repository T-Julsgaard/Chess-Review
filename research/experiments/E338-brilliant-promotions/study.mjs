import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {permission} from '../E284-high-ratings/source.mjs';
import {fingerprints,hash,json,revision as historical} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';

const study='research/experiments/E338-brilliant-promotions';
const [stage,revision]=process.argv.slice(2);
assert(['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
const files=['package.json','analysis.js','lib/chess.js',
  'research/experiments/E281-paired-accuracy/panel.mjs',
  'research/experiments/E282-rating-models/compact.mjs',
  'research/experiments/E284-high-ratings/source.mjs',
  'research/experiments/E323-brilliant-evasions/panel.mjs',
  'research/experiments/E323-brilliant-evasions/runtime.mjs',
  ...['plan.md','panel.mjs','runtime.mjs','panel.test.mjs','measure.mjs','study.mjs','run.ps1']
    .map(name=>study+'/'+name)];
const start=Date.now();
const code=await fingerprints(files);
committed(code,revision);
// Procedural preflight and provenance only. No game, model or search inputs.
const {data}=await permission('inspect',false);
const {evaluate}=await import('./measure.mjs');
const {summary,rows}=evaluate();
assert.equal(summary.allRowsDigest,hash(JSON.stringify(rows)));
assert.deepEqual(await fingerprints(files),code);
committed(code,revision);
const out='research/runs/E338/'+stage;
const run={stage,revision,command:'node '+study+'/study.mjs '+stage+' '+revision,
  role:summary.role,source:'authored setup boards only',games:0,engine:null,seed:null,workers:1,
  historicalPermission:historical,receipt:hash(json(data.receipt)),code,
  inputs:summary.inputDigest,rows:hash(json(rows)),semanticRows:summary.allRowsDigest,result:hash(json(summary)),
  node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run,results:summary,receipt:data.receipt,rows})) {
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
}
console.log(stage,summary.configurations,summary.pass,run.durationMs,run.result);
