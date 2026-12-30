import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {permission} from '../E284-high-ratings/source.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {study,ledger} from './source.mjs';
import {crossfit} from './model.mjs';
import {report} from './metrics.mjs';

const stage=process.argv[2],revision=head(),start=Date.now();
assert(['train','replay'].includes(stage));
const code=await fingerprints([ledger+'/manifest.json',
  ...['plan.md','study.mjs','metrics.mjs','model.mjs','features.json','source.mjs'].map(k=>study+'/'+k),
  'research/experiments/E296-protect-strength/metrics.mjs',
  'research/experiments/E282-rating-models/moves.mjs','research/experiments/E289-beginner-validation/scores.mjs']);
await locked(code,revision);
const {data,verifyArtifact}=await permission('train');
const features=await read(study+'/features.json');
const {binding}=features;
await locked(binding.code,features.revision);
assert.equal(features.id,hash(json(binding)));
assert.equal(binding.receipt,hash(json(data.receipt)));
assert.equal(binding.dataset,hash(json(await read(ledger+'/manifest.json'))));
const file=study+'/features.json.gz';
const rows=JSON.parse(verifyArtifact(await readFile(file),features.file,file));
assert.equal(rows.length,binding.players);
const result={players:rows.length,games:binding.games,
  withClocks:rows.flatMap(r=>r.series).filter(x=>x.clock).length,
  complete:rows.filter(r=>r.series.every(x=>x.clock)).length};
for(const key of ['plain','timed']){
  const {out,counts}=crossfit(rows,key);
  result[key]={counts,...report(out)};
}
assert.equal(result.plain.slices.general.n,result.timed.slices.general.n);
await locked(code,revision);
const meta={stage,revision,command:'node '+study+'/study.mjs '+stage,code,seed:297,
  receipt:binding.receipt,dataset:binding.dataset,features:features.file.sha256,
  result:hash(json(result)),node:process.version,cpu:os.cpus()[0].model,platform:process.platform,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
const out='research/runs/E297/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [k,v] of Object.entries({run:meta,results:result,receipt:data.receipt})){
  await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
}
console.log(out,meta.result,meta.durationMs);
