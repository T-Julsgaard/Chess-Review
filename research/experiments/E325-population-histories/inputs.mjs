import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {features} from '../E321-sf19-histories/model.mjs';
import {study,ledger} from './source.mjs';

export {study,matched};
const rebuild=(names,v)=>{
  assert(v.length===names.length&&v.every(Number.isFinite));
  return Object.fromEntries(names.map((k,i)=>[k,v[i]]));
};
export function unpack({names,tactics,rows},training){
  assert(new Set(names).size===118&&new Set(tactics).size===17);
  for(const r of rows){
    assert(training?['fit','cal'].includes(r.role):r.role==='test');
    for(const k of ['gameY','direct','q','single','tactical'])assert.equal(r[k].length,3);
    assert(r.gameY.every(v=>Number.isFinite(v)&&v>0&&v<2500));
    assert(r.direct.every(Number.isFinite));
    assert(r.q.every(q=>q.n>=10));
    assert(r.role!=='fit'||r.weight===1);
    assert(r.role!=='cal'||r.sample==='general');
    assert(r.sample==='general'?r.weight>=1:r.role==='fit'||r.weight===0);
    r.y=r.gameY[0];
    const games=r.single.map((v,i)=>({rich:rebuild(names,v),tactics:rebuild(tactics,r.tactical[i])}));
    r.x=features(games);
    delete r.single;delete r.tactical;
  }
  return rows;
}
export async function inputs(task){
  assert(['train','test'].includes(task));
  const {data,verifyArtifact}=await permission(task);
  const fitting=task==='train',name=fitting?'features':'holdout';
  const record=await matched(study,name,name,data.receipt);
  const scores=await read(ledger+'/scores.json'),dataset=await read(ledger+'/manifest.json');
  assert.equal(record.dataset,hash(json(dataset)));
  assert.equal(record.collection,scores.id);
  assert.equal(record.dataset,scores.binding.dataset);
  const file=study+'/'+name+'.json.gz';
  const rows=unpack(JSON.parse(verifyArtifact(await readFile(file),record.features,file)),fitting);
  for(const role of fitting?['fit','cal']:['test']){
    const group=rows.filter(r=>r.role===role);
    assert.equal(group.length*3,dataset.files[role].games);
    const total=Object.values(dataset.design[role].strata).reduce((a,b)=>a+b,0);
    const measured=group.reduce((sum,r)=>sum+(r.sample==='general'?r.weight:0),0);
    assert(Math.abs(total-measured)<1e-5);
  }
  return {rows,record,data,verifyArtifact};
}
