import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {inputs as previous,study as june,unpack} from '../E325-population-histories/inputs.mjs';
import {ledger as development} from '../E325-population-histories/source.mjs';

export {matched};
export const study='research/experiments/E336-direction-risk';
const model=study+'/models.json.gz';
const identity=['dataset','collection','membership'];

async function checkJune(record){
  const manifest=await read(development+'/manifest.json'),scores=await read(development+'/scores.json');
  assert.equal(manifest.id,'D025');
  assert.equal(manifest.receipt,scores.binding.receipt);
  assert.equal(record.dataset,hash(json(manifest)));
  assert.equal(record.dataset,scores.binding.dataset);
  assert.equal(record.collection,scores.id);
  assert.equal(scores.id,digest(scores.binding));
  assert.match(record.membership,/^[a-f0-9]{64}$/);
  for(const role of ['fit','cal']){
    const path=development+'/'+role+'-nodes19.json.gz';
    assert.equal(record.artifacts[path],scores.files[path].sha256);
  }
  assert(!Object.hasOwn(record.artifacts,development+'/test-nodes19.json.gz'));
}

// Verify both June runs and the locked coefficients before opening July.
// Only the fingerprints of the June observations are needed at this point.
export async function lockedFit({data,verifyArtifact}){
  const receipt={...data.receipt,purpose:'train'};
  const train=await matched(study,'train','train',receipt);
  const source=await matched(june,'features','features',receipt);
  await checkJune(source);
  for(const k of identity)assert.equal(train[k],source[k],k);
  assert.equal(train.artifacts[june+'/features.json.gz'],source.features.sha256);
  const fit=JSON.parse(verifyArtifact(await readFile(model),train.model,model));
  const cal=await read(study+'/train-results.json');
  assert.deepEqual(fit.rules,cal.rules);
  assert.equal(fit.selected,cal.selected);
  assert.equal(fit.selected,cal.checks.primary.pass?'primary':'base');
  return {train,source};
}

export function distinct(train,test){
  for(const k of identity){
    assert.match(test[k],/^[a-f0-9]{64}$/);
    assert.notEqual(test[k],train[k],k);
  }
  assert.equal(test.artifacts[model],train.model.sha256);
}

export async function inputs(task){
  assert(['train','test'].includes(task));
  if(task==='train'){
    const base=await previous('train');
    await checkJune(base.record);
    assert.equal(base.rows.filter(r=>r.role==='fit'&&r.sample==='general').length,10000);
    assert.equal(base.rows.filter(r=>r.role==='cal').length,2317);
    return base;
  }
  const base=await permission('test'),{data,verifyArtifact}=base;
  const {train}=await lockedFit(base);
  const record=await matched(study,'holdout','holdout',data.receipt);
  distinct(train,record);
  const {ledger,band}=await import('../E335-peer-confirmation/panel.mjs');
  const manifest=await read(ledger+'/manifest.json'),scores=await read(ledger+'/scores.json');
  assert.equal(manifest.id,'D026');
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(record.dataset,hash(json(manifest)));
  assert.equal(record.dataset,scores.binding.dataset);
  assert.equal(manifest.receipt,scores.binding.receipt);
  assert.equal(record.collection,scores.id);
  assert.equal(scores.id,digest(scores.binding));
  assert.equal(record.membership,scores.binding.membership);
  const path=ledger+'/test-nodes19.json.gz';
  assert.equal(record.artifacts[path],scores.files[path].sha256);
  const file=study+'/holdout.json.gz';
  const rows=unpack(JSON.parse(verifyArtifact(await readFile(file),record.features,file)),false);
  assert.equal(rows.length*3,manifest.files.test.games);
  const counts=Object.fromEntries(Object.keys(manifest.design.test.strata).map(k=>[k,0]));
  let extras=0;
  for(const r of rows){
    if(r.sample==='general'){
      assert.equal(r.weight,1);
      counts[band(r.y)]++;
    }else{
      assert(r.sample==='below'&&r.y<800&&r.weight===0);
      extras++;
    }
  }
  assert.deepEqual(counts,manifest.design.test.strata);
  const quota=manifest.quotas['2026-07'];
  assert.equal(extras,quota.below);
  assert.equal(rows.length-extras,quota.general);
  return {rows,record,data,verifyArtifact};
}
