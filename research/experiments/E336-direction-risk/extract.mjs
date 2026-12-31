import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {measures} from '../E311-sf19-peers/model.mjs';
import {game,forecast} from '../E315-moves-recognition/model.mjs';
import {features} from '../E321-sf19-histories/model.mjs';
import {mistakes} from '../E321-sf19-histories/mistakes.mjs';
import {study,lockedFit,distinct} from './inputs.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert.equal(task,'holdout');
assert(['main','replay'].includes(stage));
const base=await permission('test');
const {train,source}=await lockedFit(base);
const {panel,study:prior,ledger,side,rating}=await import('../E335-peer-confirmation/panel.mjs');
const files=['plan.md','study.mjs','model.mjs','model.test.mjs','inputs.mjs','extract.mjs','replay.ps1',
  'train.json','train-replay.json','train-results.json'];
// Bind all of June's feature dependencies and require exactly those model
// artifacts. E335 verifies the complete exclusion roster and frame origins.
const code=await fingerprints([...Object.keys(source.code),...files.map(k=>study+'/'+k),
  ...['plan.md','panel.mjs','prior.mjs','source.mjs','collect.mjs'].map(k=>prior+'/'+k),
  ...['manifest.json','registration-replay.json','scores.json'].map(k=>ledger+'/'+k),
  'research/experiments/E325-population-histories/inputs.mjs',
  'research/experiments/E284-high-ratings/source.mjs']);
await locked(code,revision);
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('test');
assert.deepEqual(data.receipt,base.data.receipt);
const inv=await read(ledger+'/scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.stage,'collection');
assert.equal(inv.id,digest(inv.binding));
assert.equal(inv.binding.dataset,hash(json(manifest)));
assert.equal(inv.binding.membership,membership);
assert.equal(inv.binding.receipt,manifest.receipt);
assert.deepEqual(inv.binding.protocols,await configs());
const artifacts={[study+'/models.json.gz']:train.model.sha256};
const meta={stage,task,revision,code,command:'node --max-old-space-size=6144 '+study+'/extract.mjs '+task+' '+stage,
  role:'independent July three-game test',seed:336,receipt:hash(json(data.receipt)),
  collection:inv.id,dataset:hash(json(manifest)),membership,artifacts,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
distinct(train,meta);

async function artifact(file,entry){
  artifacts[file]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),entry,file));
}
async function trained(name){
  const folder='research/experiments/'+name,file=folder+'/models.json.gz';
  const parent=await read(folder+'/train.json');
  await locked(parent.code,parent.revision);
  assert.equal(parent.receipt,train.receipt);
  assert.equal(parent.model.sha256,source.artifacts[file]);
  return artifact(file,parent.model);
}
const models={cal:await read('data/calibration.json'),e3:await trained('E283-performance-review'),
  e4:await trained('E284-high-ratings')};
const model=await trained('E315-moves-recognition');
const file=ledger+'/test-nodes19.json.gz',entries=await artifact(file,inv.files[file]);
assert.equal(entries.length,manifest.files.test.games);
assert.equal(entries.length,games.length);
const out='research/runs/E336/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(name,raw)=>writeFile(out+'/'+name,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));

const names=model.tree.names,rows=[],pending=[];
assert.equal(names.length,118);
let tactics;
const before=Date.now();
for(const [i,g] of games.entries()){
  assert.equal(g.role,'test');
  assert.equal(g.sourceMonth,'2026-07');
  const [signature,packed]=entries[i];
  assert.equal(signature,digest(g));
  const color=side(g);
  // E315 verifies all legal roots and played continuations. Also reject
  // scores at skipped plies, so only focal nonforced positions are present.
  const [{rich,moves}]=game(Chess,g.moves,g.timeControl,packed,models,[color]);
  assert.equal(moves.length,g.decisionCounts[color]);
  assert.equal(packed.filter(pair=>pair!==null).length,moves.length);
  assert.deepEqual(Object.keys(rich),names);
  const t=mistakes(Chess,g.moves,color,moves);
  if(!tactics)tactics=Object.keys(t);
  assert.deepEqual(Object.keys(t),tactics);
  assert.equal(tactics.length,17);
  assert(Object.values(t).every(Number.isFinite));
  pending.push({rich,tactics:t,direct:forecast(model,rich).direct,y:rating(g),q:measures(moves)});
  if(pending.length===3){
    const x=features(pending);
    assert.equal(Object.keys(x.plain).length,128);
    assert.equal(Object.keys(x.rich).length,179);
    rows.push({role:g.role,sample:g.sample,weight:g.weight,gameY:pending.map(v=>v.y),
      direct:pending.map(v=>v.direct),q:pending.map(v=>v.q),
      single:pending.map(v=>names.map(k=>v.rich[k])),tactical:pending.map(v=>tactics.map(k=>v.tactics[k]))});
    pending.length=0;
    if(i===35){
      const seconds=(before-start)/1000+(Date.now()-before)*games.length/36000;
      console.log('Projected extraction seconds',Math.round(seconds));assert(seconds<7200);
    }
    if(rows.length%500===0)console.log('Verified histories',rows.length);
  }
}
assert.equal(rows.length*3,games.length);
const [bytes,entry]=pack({names,tactics,rows});
assert(bytes.length<256*2**20);
await save('features.json.gz',bytes);meta.features=entry;
const results={histories:rows.length,roles:{test:rows.length},single:names.length,tactical:tactics.length};
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
assert(meta.durationMs<7200000);
await save('results.json',json(results));await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
