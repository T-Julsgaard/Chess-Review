import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {hash,json,fingerprints} from '../E281-paired-accuracy/panel.mjs';

export const command=(stage,rev)=>'node --max-old-space-size=6144 research/experiments/E395-repeat-harm/study.mjs '+stage+' '+rev;
export function check({run,results,receipt},stage,ref) {
  const r=JSON.parse(run);
  assert.match(ref,/^[a-f0-9]{40}$/);assert(['main','replay'].includes(stage));
  assert.equal(r.revision,ref);
  assert.equal(r.command,command(stage,ref));
  assert.equal(r.stage,stage);
  assert.equal(r.task,'test');
  assert.equal(JSON.parse(receipt).purpose,r.task);
  assert.equal(hash(receipt),r.receipt);
  assert.equal(hash(results),r.result);
  assert.match(r.projections,/^[a-f0-9]{64}$/);
  const paths=Object.keys(r.artifacts);
  assert.equal(paths.length,6);
  assert.equal(paths.filter(p=>p.endsWith('/models.json.gz')).length,3);
  assert.equal(paths.filter(p=>/D018-independent-ranks\/test(-nodes1[89])?\.json\.gz$/.test(p)).length,3);
  for(const k of ['durationMs','command','stage'])delete r[k];
  return r;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [ref,...folders]=process.argv.slice(2);
  assert([1,2].includes(folders.length));
  let a;
  for(const [i,folder] of folders.entries()){
    const stage=i?'replay':'main',data={};
    for(const k of ['run','receipt','results'])data[k]=await readFile(folder+'/'+k+'.json');
    const r=check(data,stage,ref);
    assert.deepEqual(await fingerprints(Object.keys(r.code)),r.code);
    if(i)assert.deepEqual(a,r);
    else a=r;
    console.log(stage,r.result,hash(json(r)));
  }
}
