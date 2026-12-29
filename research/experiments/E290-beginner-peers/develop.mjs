import {mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {study} from './panel.mjs';
import {source,dependencies} from './source.mjs';
import {select} from './candidate.mjs';
import {expand,engines} from './peers.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['develop','replay'].includes(stage));
const code=await fingerprints([...dependencies,study+'/develop.mjs']);
committed(code,revision);
const {rows,validation,reference,artifacts,receipt,dataset,collection}=await source('reference');
const all=rows.concat(validation);
const db=expand(reference,rows);
const options={},settings={},eligible={};
for(const e of engines){
  const v=options[e]=select(all,e);
  settings[e]=v.chosen;
  eligible[e]=v.eligible;
}
function pack(x){
  const raw=Buffer.from(JSON.stringify(x)),gz=gzipSync(raw);
  return [gz,{bytes:gz.length,sha256:hash(gz),uncompressedSha256:hash(raw)}];
}
const [peers,expanded]=pack(db),[grid,alternatives]=pack(options);
function counts(a){
  return {sides:a.length,below800:a.filter(r=>r.rating<800).length,
    lower:a.filter(r=>r.rating>=800&&r.rating<1000).length};
}
const meta={stage,revision,command:'node '+study+'/develop.mjs '+stage,code,artifacts,
  dataset,collection,receipt:hash(json(receipt)),settings,eligible,alternatives,expanded,
  validation:counts(validation),original:counts(reference),added:counts(db.rows.slice(db.original)),
  cpu:os.cpus()[0].model,platform:process.platform,node:process.version,durationMs:Date.now()-start,
  peakKiB:process.resourceUsage().maxRSS};
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const out='research/runs/E290/'+stage+'-grid-'+start;
await mkdir(out,{recursive:true});
for(const [file,b] of [['develop.json',json(meta)],['expanded.json.gz',peers],
  ['alternatives.json.gz',grid],['receipt.json',json(receipt)]])
  await writeFile(out+'/'+file,b,{flag:'wx'});
console.log(out,settings,eligible,meta.added,expanded.sha256,alternatives.sha256,meta.durationMs);
