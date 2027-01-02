import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fingerprints,hash,json,read,head} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {checkPair} from '../E378-grid-bound/study.mjs';
import {report} from '../E415-direction-costs/paired.mjs';

const root='research/experiments/',parent=root+'E415-direction-costs',fit=root+'E414-single-player-rank';
const files=d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json');
const manifest='research/datasets/D025-population-histories/manifest.json';

export async function admit(revision,own,cache){
  assert.equal(head(),revision);
  const {data,verifyArtifact}=await permission('train');
  const receipt=hash(json(data.receipt));
  assert.equal(data.receipt.purpose,'train');
  const records=await fingerprints([...files(parent),...files(fit),manifest]);
  await locked(records,revision);
  async function paired(folder){
    const [main,replay,result]=files(folder),a=await read(main),b=await read(replay);
    checkPair(a,b,receipt,'train',records[result]);
    assert.equal(a.dataset,records[manifest]);
    return a;
  }
  const source=await paired(parent),trained=await paired(fit);
  assert.equal(source.original,trained.result);
  for(const key of ['dataset','membership','collection','fitProof'])assert.equal(source[key],trained[key]);
  const m=await read(manifest);
  assert.equal(m.id,'D025');
  assert.equal(m.receipt,hash(json({...data.receipt,purpose:'collect'})));
  for(const [p,v] of Object.entries(trained.code))assert.equal(source.code[p],v);
  for(const p of files(fit))assert.equal(source.records[p],records[p]);
  const code={...source.code,...await fingerprints(own)};
  await locked(source.code,source.revision);
  committed(source.records,source.revision);
  await locked(code,revision);
  const bytes=await readFile(cache);
  assert.equal(bytes.length,source.cache.bytes);
  const rows=JSON.parse(verifyArtifact(bytes,source.cache,'E415/held.json.gz'));
  assert.equal(rows.length,10000);
  assert.equal(hash(JSON.stringify(rows)),source.features);
  assert.equal(source.cache.uncompressedSha256,source.features);
  const prior=report(rows,await read(files(fit)[2]));
  assert.equal(hash(json(prior)),source.result);
  return {rows,prior,data,code,records,receipt,source};
}
