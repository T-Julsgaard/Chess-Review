import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {game,forecast,guardOffset} from '../E315-moves-recognition/model.mjs';
import {performance} from '../E315-moves-recognition/metrics.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {measure} from '../E313-narrow-peers/model.mjs';
import {contextualRating} from '../../../lib/public-scoring.js';
import {scale,summarize,evaluate} from './spread.mjs';

const study='research/experiments/E316-rating-spread',dir=n=>'research/experiments/'+n;
const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
const source={train:'E298-performance-loss',test:'E299-independent-ranks'}[task];
assert(source&&['main','replay'].includes(stage));
const train=task==='train',name=train?'first3':'test';
const {ledger,panel}=await import('../'+source+'/panel.mjs');
const files=['plan.md','replay.ps1','study.mjs','spread.mjs','spread.test.mjs'];
if(!train)files.push('train.json','train-replay.json','train-results.json');
const code=await fingerprints([...files.map(f=>study+'/'+f),dir(source)+'/panel.mjs',
  ledger+'/manifest.json',ledger+'/'+name+'-scores.json','lib/public-scoring.js','data/calibration.json',
  ...['E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs',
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
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel(train?'train':'test');
const inv=await read(ledger+'/'+name+'-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.binding.membership,membership);assert.equal(inv.stage,name);
assert.equal(inv.id,digest(inv.binding));assert.equal(inv.binding.dataset,hash(json(manifest)));
assert.equal(inv.binding.receipt,manifest.receipt);assert.deepEqual(inv.binding.protocols,await configs());
const receipt=hash(json(data.receipt)),artifacts={};
async function artifact(file,entry){
  artifacts[file]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),entry,file));
}
async function trained(folder){
  const parent=await read(folder+'/train.json');
  await locked(parent.code,parent.revision);
  assert.equal(parent.receipt,hash(json({...data.receipt,purpose:'train'})));
  return artifact(folder+'/models.json.gz',parent.model);
}
const models={cal:await read('data/calibration.json'),e3:await trained(dir('E283-performance-review')),
  e4:await trained(dir('E284-high-ratings'))};
const path=ledger+'/'+name+'-nodes19.json.gz',entries=await artifact(path,inv.files[path]);
assert.equal(entries.length,games.length);
for(const [i,g] of games.entries())assert.equal(entries[i][0],digest(g));
const out='research/runs/E316/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node '+study+'/study.mjs '+task+' '+stage,
  role:train?'development':'exposed diagnostic only',seed:train?null:311,receipt,collection:inv.id,
  dataset:hash(json(manifest)),membership,artifacts,node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
const model=await trained(dir('E315-moves-recognition'));
const peers=train?null:await trained(dir('E313-narrow-peers'));
const groups=[];
assert.equal(games.length,train?6645:5160);
for(let i=0;i<games.length;i+=3){
  if(train&&games[i].fold!==4)continue;
  const group=[];
  for(let j=i;j<i+3;j++){
    const g=games[j],p=g.players.find(x=>x.id===g.focal);
    assert.equal(g.focal,games[i].focal);
    const [{moves,rich}]=game(Chess,g.moves,g.timeControl,entries[j][1],models,[p.color]);
    assert.equal(moves.length,g.decisionCounts[p.color]);
    const values=forecast(model,rich),row={values,rating:p.rating,general:g.sample==='general'};
    if(!train){
      const r=measure(moves,p.rating,peers,models.cal);
      const c=contextualRating(p.rating,r.q.five,moves.length,peers.five);
      assert.equal(c.rating,r.five.raw);
      Object.assign(values,{current:r.shipped.raw,hard:r.ending.raw,smaller:r.fiveSoft.raw,percentile:c.percentile});
      const {events,...tactics}=audit(Chess,g.moves,p.color);
      assert.equal(events.length,moves.length);
      Object.assign(row,{tactics,result:result(g)});
    }
    group.push(row);
  }
  groups.push(group);
  if(groups.length===4||groups.length%300===0)console.log('Verified histories',groups.length);
}
const one=groups.map(g=>summarize(g,1)),three=groups.map(g=>summarize(g,3));
let results;
if(train){
  assert.equal(groups.length,443);
  assert.equal(model.offset,guardOffset(one.map(r=>r.rating-r.values.direct)));
  results={n:groups.length,one:scale(one),three:scale(three)};
}else{
  const a=await read(study+'/train.json'),b=await read(study+'/train-replay.json');
  await locked(a.code,a.revision);
  for(const k of ['code','receipt','artifacts','result'])assert.deepEqual(a[k],b[k]);
  assert.equal(a.receipt,hash(json({...data.receipt,purpose:'train'})));
  const calibration=await read(study+'/train-results.json');
  assert.equal(a.result,hash(json(calibration)));meta.calibration=a.result;
  const general=groups.filter(g=>g[0].general);
  assert.equal(groups.length,1720);assert.equal(general.length,1200);
  results={one:evaluate(one,calibration.one),three:evaluate(three,calibration.three),
    all:performance(groups),general:performance(general)};
}
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results.json',json(results));await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
