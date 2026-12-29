import {readFile,mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,read,head,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed,decode} from '../E282-rating-models/compact.mjs';
import {digest,configs} from '../E282-rating-models/evidence.mjs';
import {evidence} from '../E282-rating-models/features.mjs';
import {inputs,predict} from '../E283-performance-review/candidate.mjs';
import {movesOnlyRating} from '../../../lib/public-scoring.js';
import {study,ledger,pinned} from './source.mjs';
import {openPanel} from './panel.mjs';
import {runFit,lockedCode} from './train.mjs';
import {position} from './style.mjs';
import {apply} from './candidate.mjs';
import {evaluate} from './audit.mjs';
import {diagnostics} from './peers.mjs';

const stage=process.argv[2],start=Date.now(),revision=head(),prior='research/experiments/E283-performance-review';
assert(['test','replay'].includes(stage));
const priorPeer='research/experiments/E282-rating-models';
const code=await fingerprints([study+'/study.mjs',study+'/audit.mjs',study+'/train.json',study+'/development.json',
  study+'/audit-notes.md',study+'/peers.mjs',study+'/reference.json',priorPeer+'/peers.mjs',
  ledger+'/scores.json',prior+'/train.json','research/experiments/E282-rating-models/evidence.mjs']);
committed(code,revision);
const freeze=await read(study+'/train.json'),older=await read(prior+'/train.json'),scores=await read(ledger+'/scores.json');
assert.deepEqual(freeze.code,await lockedCode(freeze.revision));
assert.equal(hash(json(await read(study+'/development.json'))),freeze.result);
for(const [files,ref] of [[older.code,older.revision],[scores.binding.code,scores.session.revision]]){
  committed(files,ref);
  assert.deepEqual(files,await fingerprints(Object.keys(files)));
}
assert.equal(scores.id,digest(scores.binding));
assert.deepEqual(scores.binding.protocols,await configs());
assert.deepEqual(scores.binding.protocols,older.protocols);
const out='research/runs/E284/'+stage+'-'+start;
await mkdir(out,{recursive:true});
const {manifest,data,verifyArtifact,roster}=await openPanel('test',['train','validation','test']);
assert.equal(hash(json(manifest)),freeze.dataset);
assert.equal(scores.binding.dataset,freeze.dataset);
assert.equal(scores.binding.receipt,manifest.admission);
assert.equal(freeze.receipt,hash(json({...data.receipt,purpose:'train'})));
assert.equal(older.receipt,freeze.receipt);
const {Chess}=await import(pinned('lib/chess.js'));
// Verify the exclusion rule independently of the sampler's quota logic.
const ids=new Set(),people=new Set();
for(const g of Object.values(roster).flat()){
  ids.add(g.id);
  for(const p of g.players)people.add(p.id);
}
assert.equal(people.size,manifest.accounts);assert.equal(ids.size,manifest.games);
function excluded(g){
  assert(!ids.has(g.id));
  for(const p of g.players)assert(!people.has(p.id.toLowerCase()));
}
for(const g of await data.readJson('tools/calibration/public/dataset.json.gz'))excluded(g);
const {recordsIn,metadata}=await import(pinned('research/fresh-format.mjs'));
for(const s of (await data.readJson('research/datasets/D002-fresh-prefix/sources.json')).sources){
  const frame=await data.readFrame(s.frames[0].artifact);
  for(const loc of recordsIn(frame)){
    let g;
    try{g=metadata(frame.subarray(loc.start,loc.end),s.month)}catch{continue}
    excluded(g);
  }
}
const labels=roster.train.filter(g=>g.stratum==='ordinary').flatMap(g=>g.players.map(p=>p.rating)).sort((a,b)=>a-b);
assert.equal(labels.length,20000);
const median=(labels[9999]+labels[10000])/2;
const files={};
async function artifact(file,entry){
  files[file]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),entry,file));
}
const model=await artifact(study+'/models.json.gz',freeze.model);
const old=await artifact(prior+'/models.json.gz',older.model);
const calibration=await read('data/calibration.json');
const reference=await read(study+'/reference.json'),peerFreeze=await read(priorPeer+'/train.json');
assert.equal(reference.receipt,freeze.receipt);
assert.equal(reference.observations,peerFreeze.observations);
for(const [files,ref] of [[reference.code,reference.revision],[peerFreeze.code,peerFreeze.revision]]){
  committed(files,ref);
  assert.deepEqual(files,await fingerprints(Object.keys(files)));
}
const peers=await artifact(study+'/reference.json.gz',reference.reference);
const settings=await artifact(priorPeer+'/models.json.gz',peerFreeze.model);
const peerAudit=diagnostics(peers,settings.sf19.peer,calibration);
if(stage==='replay'){
  const fresh=runFit(Chess,roster);
  assert.equal(hash(json(fresh.development)),freeze.result);
  assert.equal(digest(fresh.model),freeze.model.uncompressedSha256);
}
const games=roster.test,results={};
const styles=games.map(g=>position(Chess,g.moves,g.timeControl,g.clock));
for(const [engine,n] of [['sf19','nodes19'],['sf18','nodes18']]){
  const file=ledger+'/'+n+'.json.gz';
  const raw=await artifact(file,scores.files[file]);
  assert.equal(raw.length,games.length);
  const observed=[],masked=[];
  for(const [i,g] of games.entries()){
    const [key,packed]=raw[i];
    assert.equal(key,digest(g));
    const pairs=packed.map(pair=>pair.map(decode));
    const sides=evidence(Chess,g.moves,g.clock,g.timeControl,pairs,calibration.quality);
    for(const {color,rating} of g.players){
      const moves=sides[color],row=inputs(moves,pairs,g.timeControl,g.clock),style=styles[i][color];
      assert.equal(row.n,g.decisionCounts[color]);
      const shared={rating,median,id:g.id,stratum:g.stratum,n:row.n,equal:row.equal,
        shipped:movesOnlyRating(moves,calibration.movesOnly[engine].model)};
      const base=predict(old[engine],row);
      if(engine==='sf19')peerAudit.add(shared,moves,g.timeControl,row);
      const plain=predict(old[engine],{...row,complete:false,clock:null});
      const full=apply(model,style,base);
      const blank=apply(model,{...style,complete:false,clock:null},plain);
      assert(Math.abs(full.candidate-blank.candidate)<=100+1e-8);
      assert.equal(blank.used,false);
      assert.equal(plain.value,base.plain);
      if(!full.used)assert.equal(full.candidate,blank.candidate);
      observed.push({...shared,previous:base.value,...full});
      masked.push({...shared,previous:plain.value,...blank});
    }
  }
  results[engine]={observed:evaluate(observed),masked:evaluate(masked)};
  console.log(engine,'checked',observed.length);
}
results.context=peerAudit.finish();
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const run={stage,revision,code,command:'node '+study+'/study.mjs '+stage,seed:284,files,
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform,receipt:hash(json(data.receipt)),median,
  freeze:hash(json(freeze)),scores:hash(json(scores)),result:hash(json(results)),durationMs:Date.now()-start,
  peakKiB:process.resourceUsage().maxRSS};
for(const [name,x] of Object.entries({'results.json':results,'receipt.json':data.receipt,'run.json':run}))
  await writeFile(out+'/'+name,json(x),{flag:'wx'});
console.log(out,run.result,run.durationMs);
