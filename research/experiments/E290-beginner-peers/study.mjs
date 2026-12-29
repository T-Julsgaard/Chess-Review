import {mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {study,ledger} from './panel.mjs';
import {dependencies,source} from './source.mjs';
import {evaluate} from './metrics.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const code=await fingerprints([...dependencies,study+'/study.mjs',study+'/metrics.mjs',
  study+'/develop.mjs',study+'/develop.json',ledger+'/test-scores.json']);
committed(code,revision);
const dev=await read(study+'/develop.json');
await locked(dev.code,dev.revision);
assert.equal(dev.stage,'develop');
const {rows,artifact,artifacts,receipt,dataset,collection}=await source('test');
assert.equal(dev.dataset,dataset);assert.equal(dev.collection,collection);
assert.equal(dev.receipt,hash(json({...receipt,purpose:'train'})));
const db=await artifact(study+'/expanded.json.gz',dev.expanded);
assert.equal(db.original,dev.original.sides);
assert.equal(db.rows.length,dev.original.sides+dev.added.sides);
const choices=await artifact(study+'/alternatives.json.gz',dev.alternatives);
for(const [e,v] of Object.entries(choices))assert.deepEqual(dev.settings[e],v.chosen);
const results=evaluate(rows,db,dev.settings);
assert.equal(results.games,400);
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,seed:290,command:'node '+study+'/study.mjs '+stage,
  dataset,collection,receipt:hash(json(receipt)),cpu:os.cpus()[0].model,platform:process.platform,
  node:process.version,result:hash(json(results)),durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
const out='research/runs/E290/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
