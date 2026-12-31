import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed,decode} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {evidence} from '../E282-rating-models/features.mjs';
import {inputs,predict} from '../E283-performance-review/candidate.mjs';
import {position} from '../E284-high-ratings/style.mjs';
import {apply} from '../E284-high-ratings/candidate.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {game,fit} from './model.mjs';

const study='research/experiments/E315-moves-recognition',dir=n=>'research/experiments/'+n;
const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
const source={train:'E298-performance-loss',D019:'E303-beginner-evidence',
  D020:'E304-under-800',D021:'E314-fresh-800'}[task];
assert(source&&['main','replay'].includes(stage));
const train=task==='train',name=train?'first3':'test';
const {ledger,panel}=await import('../'+source+'/panel.mjs');
const files=['plan.md','replay.ps1','study.mjs','model.mjs','model.test.mjs'];
if(!train)files.push('train.json','train-replay.json','evaluate.mjs','metrics.mjs','metrics.test.mjs','review.mjs');
const code=await fingerprints([...files.map(f=>study+'/'+f),dir(source)+'/panel.mjs',
  ledger+'/manifest.json',ledger+'/'+name+'-scores.json','lib/public-scoring.js','data/calibration.json',
  ...['E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/moves.mjs',
    'E282-rating-models/features.mjs','E282-rating-models/evidence.mjs','E283-performance-review/train.json',
    'E283-performance-review/candidate.mjs','E284-high-ratings/train.json','E284-high-ratings/candidate.mjs',
    'E284-high-ratings/style.mjs','E289-beginner-validation/scores.mjs','E290-beginner-peers/board.mjs',
    'E291-error-direction/base.mjs','E294-decisive-mistakes/legal.mjs','E302-zero-opportunity/metrics.mjs',
    'E311-sf19-peers/model.mjs',...(!train?['E311-sf19-peers/metrics.mjs','E285-engine-performance/performance.mjs',
      'E294-decisive-mistakes/panel.mjs','E294-decisive-mistakes/audit.mjs','E294-decisive-mistakes/blind.mjs',
      'E293-strength-performance/performance.mjs','E313-narrow-peers/train.json','E313-narrow-peers/model.mjs',
      'E314-fresh-800/metrics.mjs','E314-fresh-800/test.json','E314-fresh-800/results.json']:[])].map(dir)]);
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
const out='research/runs/E315/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node '+study+'/study.mjs '+task+' '+stage,
  role:train?'development':'exposed diagnostic only',seed:train?null:311,receipt,collection:inv.id,
  dataset:hash(json(manifest)),membership,artifacts,node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
let results;
if(train){
  const rows=[],held=[],people=new Map();
  assert.equal(games.length,6645);
  for(const [i,g] of games.entries()){
    const packed=entries[i][1],colors=g.players.map(p=>p.color);
    const scored=game(Chess,g.moves,g.timeControl,packed,models,colors);
    // Compare against the original dense scoring path on a fixed sample.
    if(i<12||i%200===0){
      const pairs=packed.map(pair=>pair.map(decode));
      const sides=evidence(Chess,g.moves,null,g.timeControl,pairs,models.cal.quality);
      const styles=position(Chess,g.moves,g.timeControl,null);
      for(const [j,color] of colors.entries()){
        const x=inputs(sides[color],pairs,g.timeControl,null);
        const base=apply(models.e4,styles[color],predict(models.e3.sf19,x)).candidate;
        assert.equal(base,scored[j].rich.base);
        for(const [k,v] of Object.entries(x.rich))assert.equal(v,scored[j].rich[k]);
      }
    }
    for(const [j,p] of g.players.entries()){
      assert.equal(scored[j].moves.length,g.decisionCounts[p.color]);
      if(people.has(p.id))assert.equal(people.get(p.id),g.fold);
      people.set(p.id,g.fold);
      const row={rich:scored[j].rich,ratingTarget:p.rating};
      if(g.fold!==4)rows.push({...row,split:'train'});
      else if(i%3===0&&p.id===g.focal)held.push(row);
    }
    if(i===11)console.log('Dense parity pilot passed');
    if((i+1)%1000===0)console.log('Prepared',i+1);
  }
  assert.equal(people.size,8860);assert.equal(held.length,443);assert.equal(rows.length,10632);
  const model=fit(rows,held),[bytes,entry]=pack(model);
  await save('models.json.gz',bytes);meta.model=entry;
  results={games:games.length,people:people.size,training:rows.length,calibration:held.length,
    features:model.tree.names.length,offset:model.offset};
}else{
  const a=await read(study+'/train.json'),b=await read(study+'/train-replay.json');
  for(const k of ['code','receipt','model','artifacts','result'])assert.deepEqual(a[k],b[k]);
  const model=await trained(study);
  const {evaluate}=await import('./evaluate.mjs');
  results=await evaluate({task,Chess,games,entries,models,model,trained,save,meta,dir});
}
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results.json',json(results));await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
