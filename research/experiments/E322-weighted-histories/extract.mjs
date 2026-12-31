import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {game,forecast} from '../E315-moves-recognition/model.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {panel,ledger,rating,side} from '../E321-sf19-histories/panel.mjs';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {measures} from '../E311-sf19-peers/model.mjs';
const study='research/experiments/E322-weighted-histories';
import * as old from '../E298-performance-loss/panel.mjs';
import {group} from '../E321-sf19-histories/model.mjs';
import {mistakes} from '../E321-sf19-histories/mistakes.mjs';


const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['features','holdout'].includes(task)&&['main','replay'].includes(stage));
const fitting=task==='features',purpose=fitting?'train':'test',dir=n=>'research/experiments/'+n;
const files=['plan.md','replay.ps1','extract.mjs'];
const code=await fingerprints([...files.map(f=>study+'/'+f),
  ledger+'/manifest.json',ledger+'/registration-replay.json',ledger+'/scores.json',
  old.ledger+'/manifest.json',old.ledger+'/first3-scores.json','lib/public-scoring.js','data/calibration.json',
  ...['panel.mjs','source.mjs','prior.mjs','model.mjs','mistakes.mjs','train.json','test.json'].map(f=>dir('E321-sf19-histories/'+f)),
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
const out='research/runs/E322/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
await save('receipt.json',json(data.receipt));
const meta={stage,task,revision,code,command:'node '+study+'/extract.mjs '+task+' '+stage,
  role:fitting?'fit and calibration':'exposed D024 test features',seed:322,receipt,collection:inv.id,
  dataset:hash(json(manifest)),membership,artifacts,node:process.version,platform:process.platform,cpu:os.cpus()[0].model};
const model=await trained(dir('E315-moves-recognition'));

const parent=await read(dir('E321-sf19-histories/'+purpose+'.json'));
assert.equal(parent.receipt,receipt);assert.equal(parent.membership,membership);
assert.equal(parent.collection,inv.id);
await locked(parent.code,parent.revision);
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const training=[];

function histories(source,records,previous=false){
  const result=[],people=new Map(),pending=[];
  assert.equal(source.length,records.length);
  for(const [i,g] of source.entries()){
    if(previous&&g.fold===4)continue;
    const color=side(g),fold=previous?g.fold:null;
    const colors=previous?g.players.map(p=>p.color):[color];
    const sides=game(Chess,g.moves,g.timeControl,records[i][1],models,colors);
    if(previous){
      assert(Number.isInteger(fold)&&fold>=0&&fold<4);
      for(const [j,p] of g.players.entries()){
        if(people.has(p.id))assert.equal(people.get(p.id),fold);
        people.set(p.id,fold);
        assert.equal(sides[j].moves.length,g.decisionCounts[p.color]);
        training.push({split:'train',rich:sides[j].rich,ratingTarget:p.rating,fold});
      }
    }
    const {moves,rich}=sides[colors.indexOf(color)];
    assert.equal(moves.length,g.decisionCounts[color]);
    assert.deepEqual(Object.keys(rich),model.tree.names);
    const tactics=mistakes(Chess,g.moves,color,moves);
    pending.push({rich,tactics,fold,focal:g.focal,at:g.at,opponent:g.players.find(p=>p.id!==g.focal).id,
      y:rating(g),direct:forecast(model,rich).direct,role:previous?'fit':g.role,
      sample:g.sample,weight:previous?1:g.weight,q:measures(moves)});
    if(pending.length===3){
      assert(pending.every(x=>x.fold===fold));
      const {x,y,role,weight,base,shipped}=group(pending);
      result.push({y,role,weight,fold,base,shipped,extra:role==='fit'&&!previous,
        plain:x.plain,single:x.single,gameY:pending.map(g=>g.y),q:pending.map(g=>g.q),
        direct:pending.map(g=>g.direct)});
      pending.length=0;
      if(result.length===4||result.length%200===0)console.log('Verified histories',result.length);
    }
  }
  assert.equal(pending.length,0);
  if(previous)assert.equal(people.size,7088);
  return result;
}
const recent=histories(games,entries);
let rows=recent;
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
  rows=[...original,...recent];
  assert.equal(training.length,10632);
  assert.equal(rows.filter(r=>r.extra).length,412);
  assert.equal(rows.filter(r=>r.role==='cal').length,806);
  for(let fold=0;fold<4;fold++){
    const fit=training.filter(r=>r.fold!==fold);
    console.log('Cross-fitting E315 without fold',fold);
    const tree=fitMoves(fit,{kind:'boost',rounds:240,depth:4,clock:false});
    for(const row of original.filter(r=>r.fold===fold)){
      row.oof=row.single.map(rich=>estimate(tree,{rich}));
      assert(Number.isFinite(mean(row.oof)));
    }
  }
  assert(original.every(r=>r.oof.length===3));
}else assert.equal(rows.length,877);
for(const [path,h] of Object.entries(artifacts))assert.equal(parent.artifacts[path],h);
const names=model.tree.names;
const encoded=rows.map(({single,...rest})=>({...rest,single:single.map(x=>names.map(k=>x[k]))}));
const [bytes,entry]=pack({names,rows:encoded});
await save('features.json.gz',bytes);meta.features=entry;
const results={histories:rows.length,crossFitted:rows.filter(r=>r.oof).length,
  roles:Object.fromEntries(['fit','cal','test'].map(k=>[k,rows.filter(r=>r.role===k).length])),
  single:names.length,plain:Object.keys(rows[0].plain).length};
assert.equal(revision,head());
assert.deepEqual(code,await fingerprints(Object.keys(code)));
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results.json',json(results));await save('run.json',json(meta));
console.log(out,meta.result,meta.durationMs);
