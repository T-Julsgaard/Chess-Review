import assert from 'node:assert/strict';
import {head,read} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {lockedJune as priorLock} from '../E419-july-switch/lock.mjs';

export const self='research/experiments/E427-july-raw-evidence';
export const june='research/experiments/E426-raw-evidence';
export async function lockedJune(){
  const original=await priorLock();
  const {data}=await permission('test');
  const fit=await matched(june,'train','train',{...data.receipt,purpose:'train'});
  await locked(fit.code,head());
  assert.equal(fit.role,'June within-display evidence');
  for(const key of ['dataset','membership','collection'])assert.equal(original.fit[key],fit[key]);
  const result=await read(june+'/train-results.json');
  assert(result.pace.comparisons.strict.disjoint.signals.R.evidence);
  return {...original,development:fit};
}
