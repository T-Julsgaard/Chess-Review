import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {builds,locked,reviewer} from '../E289-beginner-validation/scores.mjs';
import os from 'node:os';
import {study as prior,ledger,panel} from '../E298-performance-loss/panel.mjs';
import {fit} from './ranges.mjs';

const study='research/experiments/E303-beginner-evidence';
const stage=process.argv[2],start=Date.now(),revision=head();
assert(['train','replay'].includes(stage));
const code=await fingerprints([study+'/ranges.mjs',study+'/calibrate.mjs',study+'/plan.md',
  prior+'/test.json',prior+'/results.json',prior+'/panel.mjs','lib/public-scoring.js',
  'research/experiments/E294-decisive-mistakes/blind.mjs',
  'research/experiments/E294-decisive-mistakes/legal.mjs']);
committed(code,revision);
const parent=await read(prior+'/test.json');
await locked(parent.code,parent.revision);
const primary=await read(prior+'/results.json');
assert.equal(hash(json(primary)),parent.result);
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('train');
const inv=await read(ledger+'/first3-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.binding.membership,membership);assert.equal(inv.stage,'first3');assert.equal(inv.id,digest(inv.binding));
assert.equal(hash(json(manifest)),inv.binding.dataset);assert.equal(inv.binding.receipt,manifest.receipt);
assert.deepEqual(inv.binding.protocols,await configs());


assert.equal(inv.id,parent.collection);
assert.equal(parent.receipt,hash(json(data.receipt)));
const {score,artifact,artifacts}=await reviewer({data,verifyArtifact,Chess});
const entries={};
for(const n of Object.values(builds)){
  const path=ledger+'/first3-'+n+'.json.gz';
  assert.equal(parent.artifacts[path],inv.files[path].sha256);
  entries[n]=await artifact(path,inv.files[path]);
  assert.equal(entries[n].length,games.length);
}
const rows=[],people=new Set();
for(let i=0;i<games.length;i+=3){
  const g=games[i];
  if(g.sample!=='general')continue;
  assert(!people.has(g.focal));people.add(g.focal);
  const a=score(g,Object.fromEntries(Object.keys(entries).map(k=>[k,entries[k][i]])),g.focal);
  assert.equal(a.length,1);rows.push(a[0]);
}
assert.equal(rows.length,1500);
const results=fit(rows);
const meta={stage,revision,code,artifacts,command:'node '+study+'/calibrate.mjs '+stage,role:'development range calibration',
  seed:null,receipt:parent.receipt,collection:inv.id,dataset:parent.dataset,parent:parent.result,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,
  durationMs:Date.now()-start,result:hash(json(results))};
const out='research/runs/E303/calibrate-'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
