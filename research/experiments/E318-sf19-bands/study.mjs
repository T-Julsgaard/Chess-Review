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
import {boost,score,calibrate,prior,label,names} from './model.mjs';
import {evaluate} from './metrics.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['train','test'].includes(task)&&['main','replay'].includes(stage));
const fitting=task==='train',dir=n=>'research/experiments/'+n;
const files=['plan.md','rules.md','replay.ps1','study.mjs','panel.mjs','prior.mjs',
  'model.mjs','metrics.mjs','model.test.mjs','collect.mjs','prefix.mjs'];
if(!fitting)files.push('train.json','train-replay.json','train-results.json');
const code=await fingerprints([...files.map(f=>study+'/'+f),
  ledger+'/manifest.json',ledger+'/registration-replay.json',ledger+'/scores.json',
  old.ledger+'/manifest.json',old.ledger+'/first3-scores.json','lib/public-scoring.js','data/calibration.json',
  ...['E317-beginner-intervals/metrics.mjs','E317-beginner-intervals/model.mjs',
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
const out='research/runs/E318/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node '+study+'/study.mjs '+task+' '+stage,
  role:fitting?'fit and calibration':'new single-game test',seed:318,bootstrapSeed:311,receipt,collection:inv.id,
  dataset:hash(json(manifest)),membership,artifacts,node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
const model=await trained(dir('E315-moves-recognition'));

const rows=[];
for(const [i,g] of games.entries()){
  const [{rich,moves}]=game(Chess,g.moves,g.timeControl,entries[i][1],models,[side(g)]);
  assert.equal(moves.length,g.decisionCounts[side(g)]);
  const {direct}=forecast(model,rich);
  rows.push({rich,role:g.role,sample:g.sample,y:rating(g),sequence:direct});
  if(i===11||i%500===499)console.log('Verified focal games',i+1);
}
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
  const original=[],seen=new Set(games.flatMap(g=>g.players.map(p=>p.id)));
  for(const [i,g] of past.games.entries()){
    assert.equal(digest(g),legacy[i][0]);
    for(const p of g.players)assert(!seen.has(p.id));
    if(g.fold===4)continue;
    const pair=game(Chess,g.moves,g.timeControl,legacy[i][1],models,g.players.map(p=>p.color));
    for(const [j,p] of g.players.entries()){
      assert.equal(pair[j].moves.length,g.decisionCounts[p.color]);
      original.push({rich:pair[j].rich,y:p.rating,role:'fit'});
    }
    if(i===11||i%1000===999)console.log('Verified D017 through game',i+1);
  }
  assert.equal(original.length,10632);
  const added=rows.filter(r=>r.role==='fit'),cal=rows.filter(r=>r.role==='cal');
  assert.equal(added.length,835);assert.equal(cal.length,1000);assert.equal(rows.length,added.length+cal.length);
  function build(a){
    const trees=boost(a);
    const maps=calibrate(cal.map(r=>({...r,raw:score(trees,r.rich)})));
    return {trees,maps};
  }
  const fitted={constant:prior(cal),original:build(original),extra:build([...original,...added])};
  for(const t of [...fitted.original.trees,...fitted.extra.trees])assert.deepEqual(t.names,model.tree.names);
  const [bytes,entry]=pack(fitted);
  await save('models.json.gz',bytes);meta.model=entry;
  const summary=a=>Object.fromEntries(names.map((k,i)=>[k,a.filter(r=>label(r.y)===i).length]));
  results={features:model.tree.names.length,original:summary(original),added:summary(added),cal:summary(cal)};
}else{
  const a=await read(study+'/train.json'),b=await read(study+'/train-replay.json');
  assert.equal(a.stage,'main');assert.equal(b.stage,'replay');assert.equal(a.task,'train');
  for(const k of ['task','revision','code','receipt','model','artifacts','result','dataset','collection','membership'])assert.deepEqual(a[k],b[k]);
  assert.equal(a.dataset,meta.dataset);assert.equal(a.collection,meta.collection);
  assert.equal(a.result,hash(json(await read(study+'/train-results.json'))));
  assert.equal(rows.length,1756);
  results=evaluate(rows,await trained(study));
}
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results.json',json(results));await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
