import {mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {dependencies} from '../E284-high-ratings/train.mjs';
import {study,ledger,panel} from './panel.mjs';
import {board,fit,predict} from './board.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['train','replay'].includes(stage));
const code=await fingerprints([...dependencies,ledger+'/manifest.json',
  'research/datasets/D010-beginner-training/manifest.json',
  ...['plan.md','board.mjs','train.mjs','panel.mjs'].map(k=>study+'/'+k)]);
committed(code,revision);
const {data,roster,manifest,fit:extra,reference,Chess,test}=await panel('train');
assert(!test.length);
const training=[...roster.train,...extra],seen=new Set(reference.flatMap(g=>g.players.map(p=>p.id)));
function rows(g){
  assert(g.split==='train');
  const x=board(Chess,g.moves,g.timeControl,g.clock);
  return g.players.map(p=>({...x[p.color],split:g.split,ratingTarget:p.rating}));
}
const pilot=training.slice(0,80).flatMap(rows);
const smoke=fit(pilot);
for(const row of pilot)assert(Object.values(predict(smoke,row)).every(Number.isFinite));
console.log('Board pilot passed',pilot.length);
const a=[];
for(const [i,g] of training.entries()){
  for(const p of g.players){assert(!seen.has(p.id));seen.add(p.id)}
  a.push(...rows(g));
  if((i+1)%3000===0)console.log('Prepared',i+1);
}
assert.equal(extra.length,1400);
const model=fit(a),raw=Buffer.from(JSON.stringify(model)),gz=gzipSync(raw);
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,command:'node '+study+'/train.mjs '+stage,seed:290,
  dataset:hash(json(manifest)),receipt:hash(json(data.receipt)),cpu:os.cpus()[0].model,
  training:training.length,sides:a.length,below800:a.filter(r=>r.ratingTarget<800).length,
  intermediate:a.filter(r=>r.ratingTarget>=1000&&r.ratingTarget<1800).length,
  timed:a.filter(r=>r.complete).length,platform:process.platform,node:process.version,
  model:{bytes:gz.length,sha256:hash(gz),uncompressedSha256:hash(raw)},
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
if(stage==='replay')assert.deepEqual((await read(study+'/train.json')).model,meta.model);
const out='research/runs/E290/'+stage+'-model-'+start;
await mkdir(out,{recursive:true});
for(const [file,b] of [['train.json',json(meta)],['model.json.gz',gz],['receipt.json',json(data.receipt)]])
  await writeFile(out+'/'+file,b,{flag:'wx'});
console.log(out,meta.model.sha256,meta.durationMs);
