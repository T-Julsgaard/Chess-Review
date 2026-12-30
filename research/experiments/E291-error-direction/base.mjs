import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {permission} from '../E284-high-ratings/source.mjs';

export const study='research/experiments/E291-error-direction';
export const engines=['sf19','sf18'];
export function pack(value){
  const raw=Buffer.from(JSON.stringify(value)),bytes=gzipSync(raw);
  return [bytes,{bytes:bytes.length,sha256:hash(bytes),uncompressedSha256:hash(raw)}];
}
export async function begin(task,files){
  const stage=process.argv[2],revision=head(),start=Date.now();
  assert([task,'replay'].includes(stage));
  const code=await fingerprints([...files,...['plan.md','base.mjs',task+'.mjs'].map(x=>study+'/'+x)]);
  committed(code,revision);
  const out='research/runs/E291/'+stage+'-'+task+'-'+start;
  await mkdir(out,{recursive:true});
  const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
  const meta={revision,stage,code,command:'node '+study+'/'+task+'.mjs '+stage,seed:291,
    cpu:os.cpus()[0].model,node:process.version,platform:process.platform};
  async function finish(receipt,results){
    assert.deepEqual(code,await fingerprints(Object.keys(code)));
    Object.assign(meta,{receipt:hash(json(receipt)),durationMs:Date.now()-start,
      peakKiB:process.resourceUsage().maxRSS},results);
    await save('receipt.json',json(receipt));
    await save(task+'.json',json(meta));
    console.log(out,meta.durationMs,meta.result);
  }
  return {save,finish};
}
export async function prepared(){
  const {data,verifyArtifact}=await permission('train');
  const meta=await read(study+'/prepare.json');
  assert.equal(meta.receipt,hash(json(data.receipt)));
  await locked(meta.code,meta.revision);
  const file=study+'/rows.json.gz';
  return {rows:JSON.parse(verifyArtifact(await readFile(file),meta.rows,file)),receipt:data.receipt,meta};
}
