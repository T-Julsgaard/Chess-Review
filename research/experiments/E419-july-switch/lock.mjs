import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {head,read} from '../E281-paired-accuracy/panel.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {lockedJune as rankLock} from '../E414-single-player-rank/lock.mjs';
import {permission} from '../E284-high-ratings/source.mjs';

export const self='research/experiments/E419-july-switch';
export async function lockedJune(){
  const rank=await rankLock();
  const {data,verifyArtifact}=await permission('test');
  const fit=await matched(self,'train','train',{...data.receipt,purpose:'train'});
  await locked(fit.code,head());
  assert.equal(fit.role,'June decision lock');
  assert.equal(fit.rankModel,rank.fit.model.sha256);
  for(const key of ['dataset','membership','collection'])assert.equal(fit[key],rank.fit[key]);
  const path=self+'/models.json.gz';
  const fits=JSON.parse(verifyArtifact(await readFile(path),fit.model,path));
  const results=await read(self+'/train-results.json');
  assert(results.replicate&&results.summary.models===digest(fits));
  assert.equal(results.proof,fit.fitProof);
  for(const key of ['plain','pace'])for(const objective of ['natural','protected']){
    assert.equal(fits[key][objective].beta.length,key==='pace'?213:201);
  }
  return {fit,fits,rank,path};
}
