import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {builds,locked,reviewer} from '../E289-beginner-validation/scores.mjs';
import os from 'node:os';
import {study as prior,ledger,panel} from '../E298-performance-loss/panel.mjs';
import {fit} from '../E303-beginner-evidence/ranges.mjs';
import {report} from './metrics.mjs';

const study='research/experiments/E308-protected-corrections';
const calibration='research/experiments/E303-beginner-evidence';
const stage=process.argv[2],start=Date.now(),revision=head();
assert(['train','replay'].includes(stage));
const code=await fingerprints([study+'/metrics.mjs',study+'/study.mjs',
  calibration+'/calibration.json',calibration+'/ranges.json',calibration+'/ranges.mjs',
  'research/experiments/E285-engine-performance/performance.mjs',study+'/plan.md',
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
const anchor=await read(calibration+'/calibration.json');
await locked(anchor.code,anchor.revision);
assert.equal(anchor.receipt,parent.receipt);
assert.equal(anchor.collection,inv.id);
assert.deepEqual(anchor.artifacts,artifacts);
assert.equal(anchor.result,hash(json(await read(calibration+'/ranges.json'))));
const rows=[],people=new Set();
for(let i=0;i<games.length;i+=3){
  const g=games[i];
  assert.equal(games[i+2].focal,g.focal);
  assert(!people.has(g.focal));people.add(g.focal);
  const a=score(g,Object.fromEntries(Object.keys(entries).map(k=>[k,entries[k][i]])),g.focal);
  assert.equal(a.length,1);
  assert.equal(a[0].rating,g.players.find(p=>p.id===g.focal).rating);
  rows.push({estimate:a[0],fold:g.fold,stratum:g.stratum,general:g.sample==='general'});
  if(rows.length%250===0)console.log('Verified players',rows.length);
}
assert.equal(rows.length,2215);
const general=rows.filter(x=>x.general).map(x=>x.estimate);
assert.equal(general.length,1500);
assert.equal(hash(json(fit(general))),anchor.result);
const results=report(rows);
assert.equal(results.plain.sf18.groups.below.n,57);
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,command:'node '+study+'/study.mjs '+stage,role:'development protected single-game corrections',
  seed:null,receipt:parent.receipt,collection:inv.id,dataset:parent.dataset,parent:parent.result,anchor:anchor.result,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,
  durationMs:Date.now()-start,result:hash(json(results))};
const out='research/runs/E308/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
