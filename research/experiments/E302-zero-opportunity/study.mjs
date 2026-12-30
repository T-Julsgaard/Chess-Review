import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {builds,locked} from '../E289-beginner-validation/scores.mjs';
import os from 'node:os';
import {display} from '../E285-engine-performance/performance.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {study as prior,ledger,panel} from '../E298-performance-loss/panel.mjs';
import {report,measure,observe} from './metrics.mjs';

const study='research/experiments/E302-zero-opportunity';
const stage=process.argv[2],start=Date.now(),revision=head();
assert(['train','replay'].includes(stage));
const code=await fingerprints([study+'/metrics.mjs',study+'/study.mjs',study+'/plan.md',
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
const cal=await read('data/calibration.json');
const entries={},artifacts={};
for(const [e,n] of Object.entries(builds)){
  const path=ledger+'/first3-'+n+'.json.gz';
  assert.equal(parent.artifacts[path],inv.files[path].sha256);
  artifacts[path]=inv.files[path].sha256;
  entries[e]=JSON.parse(verifyArtifact(await readFile(path),inv.files[path],path));
  assert.equal(entries[e].length,games.length);
}
const rows=[];
for(const [i,g] of games.entries()){
  const {color,rating}=g.players.find(p=>p.id===g.focal);
  const roots=indices(Chess,g)[color];
  const row={person:Math.floor(i/3),rating:display(rating),stratum:g.stratum,general:g.sample==='general'};
  const id=digest(g);
  for(const [e,a] of Object.entries(entries)){
    assert.equal(a[i][0],id);
    const moves=observe(a[i][1],roots,g.moves);
    row[e]=measure(moves,e,rating,cal);
  }
  row.result=result(g);
  rows.push(row);
}
const results={all:report(rows),general:report(rows.filter(r=>r.general))};
for(const k of ['below','lower','midLow','midHigh','upper'])results[k]=report(rows.filter(r=>r.stratum===k));
assert.equal(results.all.games,6645);
for(const e of Object.keys(entries))assert.equal(results.all[e].decisions,primary[e].all.movesCount.decisions);
const meta={stage,revision,code,artifacts,command:'node '+study+'/study.mjs '+stage,role:'development diagnostic',
  seed:null,receipt:parent.receipt,collection:inv.id,dataset:parent.dataset,parent:parent.result,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,
  durationMs:Date.now()-start,result:hash(json(results))};
const out='research/runs/E302/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
