import {mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {study,ledger,calibration,targets} from './panel.mjs';
import {predictor,onlyMoves,deps} from './board.mjs';

const stage=process.argv[2],revision=head(),start=Date.now();
assert(['train','replay'].includes(stage));
const code=await fingerprints([...deps,ledger+'/manifest.json',ledger+'/acquisition.json',
  ...['calibrate.mjs','plan.md','source.mjs','panel.mjs','board.mjs'].map(k=>study+'/'+k),
  'research/experiments/E291-error-direction/base.mjs','research/experiments/E294-decisive-mistakes/panel.mjs']);
committed(code,revision);
const base=await calibration(),{data,manifest,games}=base;
const artifacts={[ledger+'/calibrate.json.gz']:manifest.files[ledger+'/calibrate.json.gz'].sha256};
const predict=await predictor(base,artifacts),rows=[];
for(let i=0;i<games.length;i+=3){
  const group=games.slice(i,i+3);
  assert(group.every(g=>g.split==='calibrate'));
  const signal=predict(onlyMoves(group)),rating=group[0].players.find(p=>p.id===group[0].focal).rating;
  rows.push({signal,rating});
  if(rows.length===10||rows.length%100===0)console.log('Calibrated triplets',rows.length);
}
assert.equal(rows.length,targets.calibrate);
const [bytes,reference]=pack(rows);
const meta={stage,revision,command:'node '+study+'/calibrate.mjs '+stage,code,artifacts,
  dataset:hash(json(manifest)),receipt:hash(json(data.receipt)),reference,rows:rows.length,seed:296,
  cpu:os.cpus()[0].model,platform:process.platform,node:process.version,durationMs:Date.now()-start,
  peakKiB:process.resourceUsage().maxRSS};
assert.deepEqual(code,await fingerprints(Object.keys(code)));
if(stage==='replay')assert.deepEqual(reference,(await read(study+'/train.json')).reference);
const out='research/runs/E296/calibration-'+start;
await mkdir(out,{recursive:true});
for(const [file,b] of [['train.json',json(meta)],['reference.json.gz',bytes],['receipt.json',json(data.receipt)]])
  await writeFile(out+'/'+file,b,{flag:'wx'});
console.log(out,reference.sha256,meta.durationMs);
