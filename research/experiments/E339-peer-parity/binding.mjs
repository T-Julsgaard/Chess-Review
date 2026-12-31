// Join training provenance before allowing either fitted archive to be decoded.
// Pure functions here make the refusal paths testable with fabricated records.
import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {sources} from './sources.mjs';

export const june = 'research/experiments/E330-peer-quality';
export const prior = 'research/experiments/E313-narrow-peers';
export const ledger = 'research/datasets/D025-population-histories';
export const shipped = 'data/calibration.json';
export const proofPaths = {
  run:june+'/train.json', replay:june+'/train-replay.json', result:june+'/train-results.json',
  old:prior+'/train.json', oldReplay:prior+'/replay.json',
  manifest:ledger+'/manifest.json', inventory:ledger+'/scores.json',
};
export const modelPaths = {reference:june+'/models.json.gz', models:prior+'/models.json.gz'};
const sha = x=>assert.match(x,/^[a-f0-9]{64}$/);
const commit = x=>assert.match(x,/^[a-f0-9]{40}$/);
const digest = value=>hash(json(value));
const plain = value=>hash(JSON.stringify(value));
// E313's historical record also fingerprints unrelated evaluation results.
// Validate the record identity, but never let it expand the read allowlist.
export function dependencies(record) {
  const allowed=new Set([...sources,...Object.values(proofPaths),shipped]);
  return Object.fromEntries(Object.entries(record.code).filter(([path])=>allowed.has(path)));
}
function proof(entry) {
  assert.ok(Number.isInteger(entry?.bytes) && entry.bytes>0 && entry.bytes<128*2**20);
  sha(entry.sha256);
  sha(entry.uncompressedSha256);
}

export function bind(records,receipt,code) {
  const {run,replay,result,old,oldReplay,manifest,inventory}=records;
  assert.equal(receipt.purpose,'train');
  const train=digest(receipt);
  assert.equal(run.stage,'main');
  assert.equal(replay.stage,'replay');
  assert.equal(run.task,'train');
  assert.equal(run.role,'June general fit');
  for(const key of Object.keys(run)) {
    if (!['stage','command','durationMs'].includes(key)) assert.deepEqual(run[key],replay[key],key);
  }
  assert.equal(old.stage,'train');
  assert.equal(oldReplay.stage,'replay');
  for(const key of ['code','inputs','model','receipt','result']) assert.deepEqual(old[key],oldReplay[key],key);
  for(const record of [old,oldReplay,run,replay]) {
    commit(record.revision);
    assert.equal(record.receipt,train);
    sha(record.result);
    proof(record.model);
    sha(record.code[shipped]);
    for (const [file,expected] of Object.entries(record.code)) {
      // Only code and provenance material can enter historical source checks.
      assert.match(file,/^(?:[a-zA-Z0-9._-]+\/)*[a-zA-Z0-9._-]+\.(?:js|mjs|json|md|ps1)$/);
      assert.ok(!file.split('/').includes('..') && !file.includes('D026'));
      sha(expected);
      if (Object.hasOwn(code,file)) assert.equal(code[file],expected,file);
    }
  }
  assert.equal(run.code[shipped],old.code[shipped]);
  for (const file of [june+'/quality.mjs',prior+'/model.mjs','lib/public-scoring.js',
    proofPaths.manifest,proofPaths.inventory,proofPaths.old,proofPaths.oldReplay]) {
    sha(code[file]);
    assert.equal(run.code[file],code[file],file);
  }
  for (const file of [prior+'/model.mjs','lib/public-scoring.js']) assert.equal(old.code[file],code[file]);
  assert.equal(run.result,digest(result));
  assert.equal(result.sides,30000);
  assert.equal(result.histories,10000);
  assert.equal(manifest.id,'D025');
  assert.equal(Object.values(manifest.design.fit.strata).reduce((a,b)=>a+b,0),10000);
  assert.equal(manifest.receipt,digest({...receipt,purpose:'collect'}));
  assert.equal(run.dataset,digest(manifest));
  assert.equal(inventory.stage,'collection');
  assert.equal(inventory.id,plain(inventory.binding));
  assert.equal(inventory.binding.dataset,run.dataset);
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.equal(run.collection,inventory.id);
  assert.equal(run.protocols,digest(inventory.binding.protocols));
  const sf19=inventory.binding.protocols.nodes19;
  assert.equal(sf19.digest,plain(sf19.config));
  assert.equal(sf19.config.majorVersion,19);
  assert.deepEqual(sf19.config.budget,{kind:'nodes',value:20000});
  assert.deepEqual(sf19.config.options,{Hash:32,Threads:1,MultiPV:1,'Skill Level':20,
    UCI_LimitStrength:false,UCI_ShowWDL:true,UCI_Chess960:false});
  assert.equal(sf19.config.position,'startpos with full move history');
  assert.equal(sf19.config.reset,'ucinewgame + Clear Hash + isready before every search');
  assert.equal(sf19.config.perspective,'side to move at root');
  assert.equal(sf19.config.network,'nn-61e7af4bb97d.nnue');
  assert.equal(sf19.config.loaderSha256,'d3344124ab067fb0b90ee77873bb8e9fbf5fc01bc525fe714b0f942581e889e6');
  assert.equal(sf19.config.wasmSha256,'57ac2d72312aba346760e3f173f687a8c211208e97a87268436f7f0e10bb5387');
  sha(run.membership);
  const fitting=ledger+'/fit-nodes19.json.gz';
  sha(inventory.files[fitting].sha256);
  assert.equal(run.artifacts[fitting],inventory.files[fitting].sha256);
  assert.equal(run.artifacts[modelPaths.models],old.model.sha256);
  return {reference:run.model,models:old.model,calibration:run.code[shipped]};
}

export function openFits(binding,bytes,verifyArtifact) {
  const open=name=>JSON.parse(verifyArtifact(bytes(modelPaths[name]),binding[name],modelPaths[name]));
  const source=bytes(shipped).toString('utf8').replaceAll('\r\n','\n');
  assert.equal(hash(source),binding.calibration);
  const calibration=JSON.parse(source);
  assert.ok(calibration?.context?.sf19?.model?.peers?.length && calibration?.quality?.outcome);
  const models=open('models'), reference=open('reference');
  assert.equal(models.five.bandwidth,200);
  assert.equal(models.five.peers.length,5700);
  assert.equal(reference.length,30000);
  const whole=value=>Number.isInteger(value) && value>=1 && value<=5000;
  const valid=value=>Number.isFinite(value) && value>=0 && value<=100;
  assert.ok(models.five.peers.every(p=>whole(p.rating) && p.weight===1 && valid(p.quality)));
  assert.ok(reference.every(r=>whole(r.rating) && r.rating<2500 &&
    ['fresh','rms','worst','blend'].every(k=>valid(r[k]))));
  return {calibration,models,reference};
}
