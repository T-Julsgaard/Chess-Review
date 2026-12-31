import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {measure} from '../E313-narrow-peers/model.mjs';
import {identify} from '../E302-zero-opportunity/metrics.mjs';
import {study,ledger,panel,rating,side} from './panel.mjs';
import {disagreements} from './disagreements.mjs';

// Descriptive follow-up after the primary results were exposed. Reuse
// their verified coverage by requiring byte-identical frozen inputs.
const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('test');
const code=await fingerprints(['test.json','replay.json','results.json','followup.mjs',
  'disagreements.mjs','disagreements.test.mjs','followup.md'].map(f=>study+'/'+f));
committed(code,revision);
const parent=await read(study+'/test.json'),before=await read(study+'/results.json');
await locked(parent.code,parent.revision);
assert.equal(parent.result,hash(json(before)));
assert.equal(parent.result,(await read(study+'/replay.json')).result);
assert.equal(parent.receipt,hash(json(data.receipt)));
assert.equal(parent.membership,membership);assert.equal(parent.dataset,hash(json(manifest)));
const inv=await read(ledger+'/test-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.binding.membership,membership);
assert.equal(inv.id,digest(inv.binding));assert.equal(inv.id,parent.collection);
assert.equal(inv.binding.dataset,parent.dataset);assert.equal(inv.binding.receipt,manifest.receipt);
assert.deepEqual(inv.binding.protocols,await configs());
const prior='research/experiments/E313-narrow-peers',fit=await read(prior+'/train.json');
await locked(fit.code,fit.revision);
assert.equal(fit.receipt,hash(json({...data.receipt,purpose:'train'})));
async function artifact(path,entry){
  assert.equal(parent.artifacts[path],entry.sha256);
  return JSON.parse(verifyArtifact(await readFile(path),entry,path));
}
const models=await artifact(prior+'/models.json.gz',fit.model);
const cal=await read('data/calibration.json'),file=ledger+'/test-nodes19.json.gz';
const entries=await artifact(file,inv.files[file]);
assert.equal(entries.length,games.length);
const groups=[];
for(const [i,g] of games.entries()){
  if(i%3===0)groups.push([]);
  assert.equal(entries[i][0],digest(g));
  const roots=indices(Chess,g)[side(g)],moves=decisions(entries[i][1],roots,g.moves,cal.quality);
  const {rate,n,adverse}=audit(Chess,g.moves,side(g));assert.equal(n,moves.length);
  const {cut,tail,recovered}=identify(moves);
  groups.at(-1).push({...measure(moves,rating(g),models,cal),tactics:{rate,n,adverse},
    long:cut>=10&&tail>=3&&4*tail>=moves.length,recovery:recovered});
}
const results=disagreements(groups);
for(const [key,ctrl] of [['hard','ending'],['uncompressed','five'],['current','shipped']]){
  const a=results.all[key],p=before.ranks.all.fiveSoft[ctrl];
  assert.deepEqual([a.n,a.up,a.down,a.cells[0][2],a.cells[2][0]],
    [before.ranks.all.n,p.better,p.worse,p.repaired,p.reversed]);
  assert.equal(a.gain/a.n,p.gain);
  assert.equal(results.exceptional[key].n,before.strong.pairs);
  for(const field of ['n','up','down','gain'])assert.equal(a[field],['strict','otherEnding','recovered','remaining']
    .reduce((s,k)=>s+results[k][key][field],0));
}
assert.deepEqual(code,await fingerprints(Object.keys(code)));assert.equal(revision,head());
const meta={stage,revision,code,command:'node '+study+'/followup.mjs '+stage,role:'exploratory after E314',
  seed:null,receipt:parent.receipt,collection:inv.id,dataset:parent.dataset,parent:parent.result,
  membership,artifacts:parent.artifacts,node:process.version,platform:process.platform,cpu:os.cpus()[0].model,
  durationMs:Date.now()-start,result:hash(json(results))};
const out='research/runs/E314/followup-'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
