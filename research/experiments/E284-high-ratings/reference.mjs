import {writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {hash,json,read,head,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {begin} from '../E282-rating-models/sample.mjs';
import {study} from './source.mjs';

const revision=head(),file='research/experiments/E282-rating-models/train.json';
const code=await fingerprints([file,study+'/reference.mjs',study+'/peer-plan.md']);
committed(code,revision);
const freeze=await read(file);
assert.deepEqual(freeze.code,await fingerprints(Object.keys(freeze.code)));
committed(freeze.code,freeze.revision);
const {sample,meta,out}=await begin('train');
assert.equal(meta.observations,freeze.observations);
assert.equal(meta.receipt,freeze.receipt);
const {context}=await sample('sf19','train');
for(const [path,id] of Object.entries(meta.inputs))assert.equal(freeze.inputs[path],id);
const rows=context.map(({rating,quality,split,context})=>({rating,quality,split,context}));
assert.equal(rows.length,5700);
const bytes=Buffer.from(JSON.stringify(rows)),gz=gzipSync(bytes);
const report={revision,command:'node '+study+'/reference.mjs',code,inputs:meta.inputs,
  observations:meta.observations,receipt:meta.receipt,node:process.version,durationMs:Date.now()-meta.start,
  reference:{sha256:hash(gz),bytes:gz.length,uncompressedSha256:hash(bytes)}};
await writeFile(out+'/reference.json.gz',gz,{flag:'wx'});
await writeFile(out+'/reference.json',json(report),{flag:'wx'});
console.log(out,report.reference.sha256);
