import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {game,forecast} from '../E315-moves-recognition/model.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {panel,study,ledger,rating,side} from './panel.mjs';
import {features} from '../E321-sf19-histories/model.mjs';
import {mistakes} from '../E321-sf19-histories/mistakes.mjs';
import {measures} from '../E311-sf19-peers/model.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['features','holdout'].includes(task)&&['main','replay'].includes(stage));
const fitting=task==='features',purpose=fitting?'train':'test',dir=n=>'research/experiments/'+n;
const files=['plan.md','rules.md','replay.ps1','extract.mjs','panel.mjs','prior.mjs',
  'source.mjs','prefix.mjs','collect.mjs'];
if(!fitting)files.push('train.json','train-replay.json','train-results.json');
const code=await fingerprints([...files.map(f=>study+'/'+f),
  ledger+'/manifest.json',ledger+'/registration-replay.json',ledger+'/scores.json',
  'research/experiments/E321-sf19-histories/model.mjs',
  'research/experiments/E321-sf19-histories/mistakes.mjs',
  'research/experiments/E322-weighted-histories/inputs.mjs','lib/public-scoring.js','data/calibration.json',
  ...['E318-sf19-bands/panel.mjs','E318-sf19-bands/prior.mjs','E317-beginner-intervals/metrics.mjs','E317-beginner-intervals/model.mjs',
    'E298-performance-loss/panel.mjs','E317-beginner-intervals/source.mjs',
    'E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs',
    'E282-rating-models/features.mjs','E282-rating-models/evidence.mjs','E283-performance-review/train.json',
    'E283-performance-review/candidate.mjs','E284-high-ratings/train.json','E284-high-ratings/candidate.mjs',
    'E284-high-ratings/style.mjs','E289-beginner-validation/scores.mjs','E290-beginner-peers/board.mjs',
    'E291-error-direction/base.mjs','E294-decisive-mistakes/legal.mjs','E302-zero-opportunity/metrics.mjs',
    'E311-sf19-peers/model.mjs','E315-moves-recognition/model.mjs','E315-moves-recognition/train.json',
    'E315-moves-recognition/metrics.mjs','E311-sf19-peers/metrics.mjs','E285-engine-performance/performance.mjs',
      'E294-decisive-mistakes/panel.mjs','E294-decisive-mistakes/audit.mjs','E294-decisive-mistakes/blind.mjs',
      'E293-strength-performance/performance.mjs','E313-narrow-peers/train.json','E313-narrow-peers/model.mjs',
      'E314-fresh-800/metrics.mjs','E297-longer-history/panel.mjs'].map(dir)]);
committed(code,revision);
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel(purpose);
if(!fitting){
  const trained=await matched(study,'train','train',{...data.receipt,purpose:'train'});
  assert.equal(trained.dataset,hash(json(manifest)));
  verifyArtifact(await readFile(study+'/models.json.gz'),trained.model,study+'/models.json.gz');
}
const protocols=await configs();
async function scores(file,source){
  const inv=await read(file);
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.binding.dataset,hash(json(source)));
  assert.equal(inv.binding.receipt,source.receipt);
  assert.deepEqual(inv.binding.protocols,protocols);
  return inv;
}
const inv=await scores(ledger+'/scores.json',manifest);
assert.equal(inv.stage,'collection');
const receipt=hash(json(data.receipt)),artifacts={};
async function artifact(file,entry){
  artifacts[file]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),entry,file));
}
async function trained(folder,filename='models.json.gz'){
  const parent=await read(folder+'/train.json');
  await locked(parent.code,parent.revision);
  assert.equal(parent.receipt,hash(json({...data.receipt,purpose:'train'})));
  return artifact(folder+'/'+filename,parent.model);
}
const models={cal:await read('data/calibration.json'),e3:await trained(dir('E283-performance-review')),
  e4:await trained(dir('E284-high-ratings'))};

const entries=[];
for(const role of fitting?['fit','cal']:['test']){
  const path=ledger+'/'+role+'-nodes19.json.gz';
  const part=await artifact(path,inv.files[path]);
  assert.equal(part.length,manifest.files[role].games);
  entries.push(...part);
}
assert.equal(entries.length,games.length);
for(const [i,g] of games.entries())assert.equal(entries[i][0],digest(g));
const out='research/runs/E325/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node --max-old-space-size=6144 '+study+'/extract.mjs '+task+' '+stage,
  role:fitting?'fit and calibration':'disjoint three-game test',seed:325,receipt,collection:inv.id,
  dataset:hash(json(manifest)),membership,artifacts,node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
const model=await trained(dir('E315-moves-recognition'));

const names=model.tree.names,rows=[],seen=new Set(),pending=[];
assert.equal(names.length,118);
let tactics;
const before=Date.now();
for(const [i,g] of games.entries()){
  const color=side(g);
  const [{rich,moves}]=game(Chess,g.moves,g.timeControl,entries[i][1],models,[color]);
  assert.equal(moves.length,g.decisionCounts[color]);
  assert.deepEqual(Object.keys(rich),names);
  const t=mistakes(Chess,g.moves,color,moves);
  if(!tactics)tactics=Object.keys(t);
  assert.deepEqual(Object.keys(t),tactics);assert.equal(tactics.length,17);
  pending.push({rich,tactics:t,direct:forecast(model,rich).direct,y:rating(g),q:measures(moves)});
  if(pending.length===3){
    const first=games[i-2];
    assert.equal(first.focal,g.focal);
    assert(!seen.has(g.focal));seen.add(g.focal);
    const x=features(pending);
    assert.equal(Object.keys(x.plain).length,128);
    assert.equal(Object.keys(x.rich).length,179);
    rows.push({role:g.role,sample:g.sample,weight:g.weight,gameY:pending.map(v=>v.y),
      direct:pending.map(v=>v.direct),q:pending.map(v=>v.q),
      single:pending.map(v=>names.map(k=>v.rich[k])),tactical:pending.map(v=>tactics.map(k=>v.tactics[k]))});
    pending.length=0;
    if(i===35){
      const seconds=(Date.now()-before)*games.length/36000;
      console.log('Projected extraction seconds',Math.round(seconds));assert(seconds<7200);
    }
    if(rows.length%500===0)console.log('Verified histories',rows.length);
  }
}
assert.equal(rows.length*3,games.length);
const [bytes,entry]=pack({names,tactics,rows});
assert(bytes.length<256*2**20);
await save('features.json.gz',bytes);meta.features=entry;
const roles=Object.fromEntries(['fit','cal','test'].map(k=>[k,rows.filter(r=>r.role===k).length]));
const results={histories:rows.length,roles,single:names.length,tactical:tactics.length};
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results.json',json(results));await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
