import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {permission} from '../E284-high-ratings/source.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {head} from '../E281-paired-accuracy/panel.mjs';

export const self='research/experiments/E405-july-pace';
export async function lockedJune(){
  const {data,verifyArtifact}=await permission('test');
  const fit=await matched(self,'train','train',{...data.receipt,purpose:'train'});
  await locked(fit.code,head());
  assert.equal(fit.role,'June fit for July confirmation');
  const path=self+'/models.json.gz';
  const model=JSON.parse(verifyArtifact(await readFile(path),fit.model,path));
  assert.equal(model.control.beta.length,190);assert.equal(model.pace.beta.length,202);
  return {fit,model,path};
}
