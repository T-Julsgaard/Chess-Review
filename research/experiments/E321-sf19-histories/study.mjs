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
import * as old from '../E298-performance-loss/panel.mjs';
import {train,group} from './model.mjs';
import {mistakes} from './mistakes.mjs';
import {evaluation,summary} from './metrics.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['train','test'].includes(task)&&['main','replay'].includes(stage));
const fitting=task==='train',dir=n=>'research/experiments/'+n;
const files=['plan.md','rules.md','replay.ps1','study.mjs','panel.mjs','prior.mjs',
  'source.mjs','mistakes.mjs','mistakes.md','mistakes.test.mjs','panel.test.mjs','prefix.test.mjs',
  'design.mjs','design.test.mjs','model.mjs','metrics.mjs','model.test.mjs','collect.mjs','prefix.mjs'];
if(!fitting)files.push('train.json','train-replay.json','train-results.json');
const code=await fingerprints([...files.map(f=>study+'/'+f),
  ledger+'/manifest.json',ledger+'/registration-replay.json',ledger+'/scores.json',
  old.ledger+'/manifest.json',old.ledger+'/first3-scores.json','lib/public-scoring.js','data/calibration.json',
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
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel(task);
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
const out='research/runs/E321/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node '+study+'/study.mjs '+task+' '+stage,
  role:fitting?'fit and calibration':'disjoint three-game test',seed:321,bootstrapSeed:321,receipt,collection:inv.id,
  dataset:hash(json(manifest)),membership,artifacts,node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
const model=await trained(dir('E315-moves-recognition'));

function histories(source,records,previous=false){
  const result=[],people=new Set(),pending=[];
  assert.equal(source.length,records.length);
  for(const [i,g] of source.entries()){
    if(previous&&g.fold===4)continue;
    const color=side(g);
    const [{rich,moves}]=game(Chess,g.moves,g.timeControl,records[i][1],models,[color]);
    assert.equal(moves.length,g.decisionCounts[color]);
    assert.deepEqual(Object.keys(rich),model.tree.names);
    const tactics=mistakes(Chess,g.moves,color,moves);
    assert.equal(Object.keys(tactics).length,17);
    pending.push({rich,tactics,focal:g.focal,at:g.at,opponent:g.players.find(p=>p.id!==g.focal).id,
      y:rating(g),direct:forecast(model,rich).direct,role:previous?'fit':g.role,
      sample:g.sample,weight:previous?1:g.weight});
    if(pending.length===3){
      assert(!people.has(g.focal));people.add(g.focal);
      result.push(group(pending.splice(0)));
      if(result.length===4||result.length%100===0)console.log('Verified histories',result.length);
    }
  }
  assert.equal(pending.length,0);
  return result;
}
const rows=histories(games,entries);
let results;
if(fitting){
  const past=await old.panel('train');
  const earlier=await scores(old.ledger+'/first3-scores.json',past.manifest);
  assert.equal(earlier.stage,'first3');
  assert.equal(earlier.binding.membership,past.membership);
  assert.deepEqual(data.receipt,past.data.receipt);
  meta.priorCollection=earlier.id;
  const path=old.ledger+'/first3-nodes19.json.gz';
  const legacy=await artifact(path,earlier.files[path]);
  assert.equal(legacy.length,past.games.length);
  const seen=new Set(games.flatMap(g=>g.players.map(p=>p.id)));
  for(const [i,g] of past.games.entries()){
    assert.equal(digest(g),legacy[i][0]);
    for(const p of g.players)assert(!seen.has(p.id));
  }
  const original=histories(past.games,legacy,true);
  assert.equal(original.length,1772);
  const added=rows.filter(r=>r.role==='fit'),cal=rows.filter(r=>r.role==='cal');
  assert.equal(added.length,412);assert.equal(rows.length,added.length+cal.length);
  assert(Math.abs(cal.reduce((s,r)=>s+r.weight,0)-8000)<1e-6);
  assert.deepEqual({...summary(cal),general:0},manifest.design.cal.picked);
  console.log('Fitting three-game and matched single-game trees');
  const fitted=train([...original,...added],cal);
  assert.deepEqual(fitted.trees.single.names,model.tree.names);
  const [bytes,entry]=pack(fitted);
  await save('models.json.gz',bytes);meta.model=entry;
  results={features:Object.fromEntries(Object.entries(fitted.trees).map(([k,t])=>[k,t.names.length])),
    original:summary(original),added:summary(added),cal:summary(cal)};
}else{
  const a=await read(study+'/train.json'),b=await read(study+'/train-replay.json');
  assert.equal(a.stage,'main');assert.equal(b.stage,'replay');assert.equal(a.task,'train');
  for(const k of ['task','revision','code','receipt','model','artifacts','result','dataset','collection','membership'])assert.deepEqual(a[k],b[k]);
  assert.equal(a.dataset,meta.dataset);assert.equal(a.collection,meta.collection);
  assert.equal(a.result,hash(json(await read(study+'/train-results.json'))));
  assert(Math.abs(rows.reduce((s,r)=>s+r.weight,0)-8000)<1e-6);
  assert.deepEqual({...summary(rows.filter(r=>r.weight)),general:0},manifest.design.test.picked);
  results=evaluation(rows,await trained(study));
}
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results.json',json(results));await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
