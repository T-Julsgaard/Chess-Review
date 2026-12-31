import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {panel,study as prior,ledger} from '../E325-population-histories/panel.mjs';

export const screen='research/experiments/E332-fresh-brilliant-offers';
const peers='research/experiments/E330-peer-quality';
export async function source(){
  const {data,verifyArtifact,games,manifest,membership}=await panel('test');
  const holdout=await matched(prior,'holdout','holdout',data.receipt);
  const dataset=hash(json(manifest)),receipt=hash(json(data.receipt));
  assert.equal(holdout.dataset,dataset);
  assert.equal(holdout.membership,membership);
  for(const study of [prior,peers]){
    const fit=await matched(study,'train','train',{...data.receipt,purpose:'train'});
    assert.equal(fit.dataset,dataset);assert.notEqual(fit.membership,membership);
    assert.equal(fit.collection,holdout.collection);
    verifyArtifact(await readFile(study+'/models.json.gz'),fit.model,study+'/models.json.gz');
  }
  const inventory=await read(ledger+'/scores.json');
  await locked(inventory.binding.code,inventory.session.revision);
  assert.equal(inventory.stage,'collection');
  assert.equal(inventory.id,digest(inventory.binding));
  assert.equal(inventory.id,holdout.collection);
  assert.equal(inventory.binding.dataset,dataset);
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.deepEqual(inventory.binding.protocols,await configs());
  const file=ledger+'/test-nodes19.json.gz';
  const scores=inventory.files[file].sha256;
  assert.equal(scores,holdout.artifacts[file]);
  const entries=JSON.parse(verifyArtifact(await readFile(file),inventory.files[file],file));
  assert.equal(games.length,4090*3);assert.equal(entries.length,games.length);
  for(const [i,g] of games.entries())assert.equal(entries[i][0],digest(g));
  return {games,entries,verifyArtifact,receipt:data.receipt,provenance:{
    dataset,membership,collection:inventory.id,scores,receipt}};
}

export async function screened(revision){
  const {games,entries,verifyArtifact,receipt,provenance}=await source();
  const retained=await fingerprints(['main.json','replay.json','results.json'].map(f=>screen+'/'+f));
  await locked(retained,revision);
  const main=await read(screen+'/main.json'),repeat=await read(screen+'/replay.json');
  assert.equal(main.stage,'main');assert.equal(repeat.stage,'replay');
  for(const k of Object.keys(main))if(!['stage','durationMs','command','peakKiB','projected'].includes(k))
    assert.deepEqual(main[k],repeat[k],k);
  assert.equal(main.role,'independent August board screen');
  assert.deepEqual(main.provenance,provenance);
  await locked(main.code,main.revision);
  assert.equal(main.result,hash(json(await read(screen+'/results.json'))));
  const file=screen+'/cases.json.gz';
  const records=JSON.parse(verifyArtifact(await readFile(file),main.proof,file));
  return {games,entries,records,receipt,provenance:{...provenance,revision:main.revision,
    screen:retained,proof:main.proof,result:main.result}};
}
