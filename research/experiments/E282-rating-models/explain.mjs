// Descriptive coefficient audit after development. No held-out scores,
// fitting, hyperparameter changes, or selection allowed here.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {panel,hash,json,read,head,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {ledger,study} from './panel.mjs';
import {committed} from './compact.mjs';

const revision=head(),file=study+'/models.json.gz';
const code=await fingerprints([study+'/train.json',study+'/development.json',study+'/explain.mjs',
  ledger+'/observations.json',ledger+'/manifest.json']);
committed(code,revision);
const {receipt,verifyArtifact,manifest}=await panel('train');
const data=await read(ledger+'/manifest.json'),inventory=await read(ledger+'/observations.json');
const freeze=await read(study+'/train.json');
assert.equal(data.D003,hash(json(manifest)));
assert.equal(inventory.dataset,hash(json(data)));
assert.equal(freeze.observations,hash(json(inventory)));
assert.equal(freeze.receipt,hash(json(receipt)));
const models=JSON.parse(verifyArtifact(await readFile(file),freeze.model,file));
const audit={};
for(const [engine,m] of Object.entries(models)){
  const linear=m.best.linear,j=linear.featureNames.indexOf('clockCoverage');
  assert(j>=0);
  const mean=linear.center[j],sd=linear.scale[j],slope=linear.coefficients[j+1]/sd;
  assert.equal(mean,m.best.impute.clockCoverage);
  audit[engine]={scale:m.scale,noClock:m.noClock.settings,settings:m.best.settings,mean,sd,slope,
    zeroVsMean:slope*(0-mean),oneMissingOfTenVsMean:slope*(.9-mean)};
}
const out='research/runs/E282/coefficients-'+Date.now();
await mkdir(out,{recursive:true});
await writeFile(out+'/receipt.json',json(receipt));
const record={revision,command:'node '+study+'/explain.mjs',code,receipt:freeze.receipt,
  model:freeze.model.sha256,role:'development explanation only',node:process.version,audit};
await writeFile(out+'/coefficients.json',json(record));
console.log(out,audit);
