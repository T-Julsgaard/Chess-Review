import {mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {queue,configs} from '../E282-rating-models/evidence.mjs';
import {ledger as D4,cohort} from '../E282-rating-models/panel.mjs';
import {study} from './panel.mjs';
import {builds,dependencies,reviewer} from './scores.mjs';

const start=Date.now(),revision=head(),stage=process.argv[2];
assert(['train','replay'].includes(stage));
const code=await fingerprints([...dependencies,study+'/reference.mjs',D4+'/observations.json',
  'research/experiments/E282-rating-models/panel.mjs',D4+'/manifest.json']);
committed(code,revision);
const base=await cohort('train'),book=await read(D4+'/observations.json');
assert.deepEqual(book.protocols,await configs());
assert.equal(book.dataset,hash(json(base.d004)));
assert.equal(book.admission,hash(json({...base.receipt,purpose:'collect'})));
const {score,artifact,artifacts}=await reviewer(base);
const train=base.games.filter(g=>g.split==='train'),scores={};
assert.equal(train.length,2850);
const names=Object.values(builds),games=queue(train,names[0]);
for(const name of names){
  assert(queue(train,name).every((g,i)=>g===games[i]));
  const file=D4+'/'+name+'-train.json.gz';
  scores[name]=await artifact(file,book.files[file]);
  assert.equal(scores[name].length,train.length);
}
const rows=[];
for(const [i,g] of games.entries()){
  assert.equal(g.split,'train');
  rows.push(...score(g,Object.fromEntries(names.map(n=>[n,scores[n][i]]))));
  if((i+1)%500===0)console.log('Reference games checked',i+1);
}
assert.equal(rows.length,games.flatMap(g=>g.players.filter(p=>p.rating<2500)).length);
const raw=Buffer.from(JSON.stringify(rows)),compressed=gzipSync(raw);
const reference={bytes:compressed.length,sha256:hash(compressed),uncompressedSha256:hash(raw)};
const meta={stage,revision,command:'node '+study+'/reference.mjs '+stage,code,artifacts,
  dataset:book.dataset,receipt:hash(json(base.receipt)),games:train.length,sides:rows.length,reference,
  cpu:os.cpus()[0].model,platform:process.platform,node:process.version,durationMs:Date.now()-start,
  peakKiB:process.resourceUsage().maxRSS};
assert.deepEqual(code,await fingerprints(Object.keys(code)));
if(stage==='replay')assert.deepEqual(reference,(await read(study+'/train.json')).reference);
const out='research/runs/E288/reference-'+start;
await mkdir(out,{recursive:true});
for(const [file,b] of [['train.json',json(meta)],['reference.json.gz',compressed],['receipt.json',json(base.receipt)]])
  await writeFile(out+'/'+file,b,{flag:'wx'});
console.log(out,rows.length,reference.sha256,meta.durationMs);
