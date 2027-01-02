import assert from 'node:assert/strict';
import {head,read} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {lockedJune as priorLock} from '../E419-july-switch/lock.mjs';

export const self='research/experiments/E433-july-defense';
export const june='research/experiments/E432-material-defense';
export async function lockedJune(){
  const original=await priorLock();
  const {data}=await permission('test');
  const fit=await matched(june,'train','train',{...data.receipt,purpose:'train'});
  await locked(fit.code,head());
  assert.equal(fit.role,'June material defense');
  for(const key of ['dataset','membership','collection'])assert.equal(original.fit[key],fit[key]);
  const result=await read(june+'/train-results.json');
  const main=result.scores.pace.panels[3];
  assert.equal(result.input,fit.cache.uncompressedSha256);
  assert(!main.pursue&&main.reach);
  assert(main.full.n>=100&&main.opposite.n>=50);
  assert(main.full.material.lower>.5&&main.opposite.material.lower>.5);
  return {...original,development:fit};
}
