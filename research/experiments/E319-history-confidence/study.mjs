import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {permission} from '../E284-high-ratings/source.mjs';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {study as prior,ledger} from '../E297-longer-history/source.mjs';
import {study} from './model.mjs';

const root='research/experiments/E319-history-confidence';
const [stage,revision]=process.argv.slice(2), start=Date.now();
assert(['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
const code=await fingerprints([
  ...['model.mjs','model.test.mjs','plan.md','study.mjs','run.ps1'].map(k=>root+'/'+k),
  ledger+'/manifest.json',prior+'/features.json',prior+'/source.mjs',
  'research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E284-high-ratings/source.mjs',
  'research/experiments/E282-rating-models/compact.mjs',
  'research/experiments/E281-paired-accuracy/panel.mjs'
]);
await locked(code,revision);

// Same guarded D017 derivative admission as E297/study.mjs.
const {data,verifyArtifact}=await permission('train');
const features=await read(prior+'/features.json');
const {binding}=features;
await locked(binding.code,features.revision);
assert.equal(features.id,hash(json(binding)));
assert.equal(binding.receipt,hash(json(data.receipt)));
assert.equal(binding.dataset,hash(json(await read(ledger+'/manifest.json'))));
const file=prior+'/features.json.gz';
const rows=JSON.parse(verifyArtifact(await readFile(file),features.file,file));
assert.equal(rows.length,binding.players);
assert.equal(rows.length*6,binding.games);
const results=study(rows);
await locked(code,revision);
const run={stage,revision,command:'node '+root+'/study.mjs '+stage+' '+revision,
  role:'exposed D017 development, nested whole-player cross-fit',code,seed:319,
  engine:'none, frozen E290 plain scores',workers:1,players:rows.length,games:binding.games,
  receipt:binding.receipt,dataset:binding.dataset,features:features.file.sha256,
  model:binding.model,result:hash(json(results)),node:process.version,
  cpu:os.cpus()[0].model,platform:process.platform,arch:process.arch,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
const out='research/runs/E319/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [k,v] of Object.entries({run,results,receipt:data.receipt})){
  await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
}
console.log(out,run.result,run.durationMs);
