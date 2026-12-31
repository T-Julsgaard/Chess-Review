import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {permission} from '../E284-high-ratings/source.mjs';

export const study='research/experiments/E322-weighted-histories';
export const prior='research/experiments/E321-sf19-histories';
export async function matched(folder,name,task,receipt){
  const paths=['','-replay','-results'].map(s=>folder+'/'+name+s+'.json');
  await locked(await fingerprints(paths),head());
  const a=await read(paths[0]),b=await read(paths[1]);
  assert.equal(a.stage,'main');assert.equal(b.stage,'replay');
  assert.equal(a.task,task);
  for(const k of Object.keys(a))if(!['stage','command','durationMs'].includes(k))assert.deepEqual(a[k],b[k],k);
  assert.equal(a.receipt,hash(json(receipt)));
  assert.equal(a.result,hash(json(await read(paths[2]))));
  await locked(a.code,a.revision);
  return a;
}
export async function inputs(task){
  assert(['train','test'].includes(task));
  const {data,verifyArtifact}=await permission(task);
  const name=task==='train'?'features':'holdout';
  const record=await matched(study,name,name,data.receipt);
  const source=await matched(prior,task,task,data.receipt);
  for(const k of ['dataset','membership','collection','priorCollection'])assert.equal(record[k],source[k]);
  for(const [path,h] of Object.entries(record.artifacts))assert.equal(source.artifacts[path],h);
  const file=study+'/'+name+'.json.gz';
  const {names,rows}=JSON.parse(verifyArtifact(await readFile(file),record.features,file));
  assert.equal(names.length,118);
  assert.equal(rows.length,task==='train'?2990:877);
  for(const r of rows){
    assert(task==='train'?['fit','cal'].includes(r.role):r.role==='test');
    assert.equal(r.gameY.length,3);assert.equal(r.gameY[0],r.y);
    assert.equal(r.q.length,3);assert.equal(r.direct.length,3);
    assert.equal(r.single.length,3);
    assert.equal(Object.keys(r.plain).length,128);
    assert.equal(r.base,r.direct.reduce((s,v)=>s+v,0)/3);
    assert(r.single.every(a=>a.length===names.length&&a.every(Number.isFinite)));
    if(r.role==='fit'&&!r.extra)assert(r.oof?.length===3&&r.oof.every(Number.isFinite));
    else assert(!r.oof&&r.fold===null);
  }
  return {data,verifyArtifact,record,names,rows};
}
