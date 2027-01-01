import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {posix} from 'node:path';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {evidence} from '../E282-rating-models/features.mjs';
import {inputs,predict} from '../E283-performance-review/candidate.mjs';
import {position} from '../E284-high-ratings/style.mjs';
import {apply} from '../E284-high-ratings/candidate.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {validate,rating,side} from '../E297-longer-history/panel.mjs';
import {game} from '../E315-moves-recognition/model.mjs';
import {loaded,study as originalStudy,ledger} from '../E361-six-games/admission.mjs';
import {report as baseline,refit} from '../E361-six-games/effects.mjs';
import {inputs as archive,matched,study as extracted,prior as historyModel} from '../E322-weighted-histories/inputs.mjs';
import {records,extras,refitH} from './loader.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);
const study='research/experiments/E370-repeat-confirmation';
const originalSource='research/datasets/D022-beginner-intervals';
const fitSource='research/datasets/D024-history-calibration';
assert.equal(os.availableParallelism(),1);
const direct='research/experiments/E315-moves-recognition';
const original=ledger+'/first3-nodes19.json.gz',recent=originalStudy+'/last3-nodes19.json.gz';
const out='research/runs/E370/'+stage;
const save=(name,value)=>writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
const timing={stage};
const elapsed=()=>Date.now()-start;
function budget(estimate){
  assert(Number.isFinite(estimate)&&estimate>=0);
  console.log('Projected cumulative seconds',Math.round(estimate/1000));
  assert(estimate<2700000);
}

// Record the export's local code closure, plus the exact parent bindings.
const modules=new Set();
async function include(file){
  if(modules.has(file))return;
  assert(!posix.isAbsolute(file)&&!file.startsWith('../'));
  modules.add(file);
  const src=await readFile(file,'utf8');
  for(const [,name] of src.matchAll(/from\s*['"](\.[^'"]+\.(?:mjs|js|cjs))['"]/g)){
    await include(posix.join(posix.dirname(file),name));
  }
}
await include(study+'/study.mjs');
await include(study+'/effects.mjs');
await include(study+'/effects.test.mjs');
await include(study+'/loader.test.mjs');
const files=(dir,keys)=>keys.map(k=>dir+'/'+k);
const code=await fingerprints([...modules,...files(study,['plan.md','loader.md','replay.ps1']),
  ...files(originalStudy,['plan.md','analysis.md','replay.ps1','last3-scores.json','last3-verification.json']),
  ...[originalStudy,historyModel].flatMap(d=>files(d,['train.json','train-replay.json','train-results.json'])),
  ...files(extracted,['features.json','features-replay.json','features-results.json']),
  ...[originalSource,fitSource].flatMap(d=>files(d,['manifest.json','registration-replay.json'])),
  fitSource+'/scores.json',
  ...files(ledger,['prior.json','acquisition.json','manifest.json','registration-replay.json','first3-scores.json']),
  ...files(direct,['train.json','train-replay.json','train-results.json']),
  'research/experiments/E283-performance-review/train.json','research/experiments/E284-high-ratings/train.json',
  'package.json','data/calibration.json','tools/calibration/engine-host.cjs']);
await locked(code,revision);
const {data,verifyArtifact,Chess,manifest,games,first,last,firstScores,lastScores,
  firstInventory,lastInventory,membership,firstMembership,lastMembership}=await loaded();
assert.equal(data.receipt.purpose,'train');
const receipt=hash(json(data.receipt)),dataset=hash(json(manifest));
assert.equal(manifest.id,'D017');assert.equal(manifest.role,'development');
assert.equal(manifest.accounts,15505);assert.equal(manifest.games,13290);
assert.equal(games.length,manifest.games);
assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
const membershipOf=rows=>hash(json(rows.map(r=>hash(json(r)))));
assert.equal(membershipOf(games),membership);
assert.equal(membershipOf(first),firstMembership);
assert.equal(membershipOf(last),lastMembership);
const protocols=await configs();
for(const [inv,name,members] of [[firstInventory,'first3',firstMembership],[lastInventory,'last3',lastMembership]]){
  assert.equal(inv.stage,name);
  assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.binding.membership,members);
  assert.equal(inv.binding.dataset,dataset);
  assert.equal(inv.binding.receipt,manifest.receipt);
  assert.deepEqual(inv.binding.protocols,protocols);
}
assert.equal(lastInventory.binding.firstMembership,firstMembership);
assert.equal(lastInventory.binding.fullMembership,membership);
const artifacts={[ledger+'/development.json.gz']:manifest.file.sha256,
  [original]:firstInventory.files[original].sha256,[recent]:lastInventory.files[recent].sha256};
const train=await read(direct+'/train.json'),repeat=await read(direct+'/train-replay.json');
assert.equal(train.stage,'main');assert.equal(repeat.stage,'replay');
assert.deepEqual(Object.keys(train).sort(),Object.keys(repeat).sort());
for(const k of Object.keys(train))if(!['stage','durationMs','command'].includes(k)){
  assert.deepEqual(train[k],repeat[k],k);
}
assert.equal(train.task,'train');
assert.equal(train.membership,firstMembership);
assert.equal(train.collection,firstInventory.id);
assert.equal(train.dataset,dataset);
assert.equal(train.artifacts[original],artifacts[original]);
assert.equal(train.result,hash(json(await read(direct+'/train-results.json'))));
assert.equal(train.code['data/calibration.json'],code['data/calibration.json']);
async function trained(folder,parent){
  await locked(parent.code,parent.revision);
  assert.equal(parent.receipt,receipt);
  const file=folder+'/models.json.gz';
  if(folder!==direct)assert.equal(train.artifacts[file],parent.model.sha256);
  artifacts[file]=parent.model.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),parent.model,file));
}
const models={cal:await read('data/calibration.json')};
for(const [key,name] of [['e3','E283-performance-review'],['e4','E284-high-ratings']]){
  const dir='research/experiments/'+name;
  models[key]=await trained(dir,await read(dir+'/train.json'));
}
const {tree}=await trained(direct,train);
assert.equal(tree.names.length,118);
await mkdir(out,{recursive:true});
await save('receipt',data.receipt);
const prior=await matched(originalStudy,'train','train',data.receipt);
assert.equal(prior.dataset,dataset);
assert.equal(prior.membership,membership);
assert.equal(prior.firstMembership,firstMembership);
assert.equal(prior.lastMembership,lastMembership);
assert.equal(prior.firstCollection,firstInventory.id);
assert.equal(prior.lastCollection,lastInventory.id);
assert.deepEqual(prior.artifacts,artifacts);
assert.equal(prior.direct,digest(tree));
assert.deepEqual(prior.engine,protocols.nodes19);

// The only fitting supplement is E321's signed-off D022 training
// subset. D024 calibration, E322 direct and OOF values are never used.
const x=await archive('train');
assert.deepEqual(x.data.receipt,data.receipt);
assert.deepEqual(x.names,tree.names);
const parent=await matched(historyModel,'train','train',data.receipt);
assert.equal(parent.priorCollection,firstInventory.id);
for(const [file,value] of Object.entries(artifacts)){
  if(file===original||file.endsWith('/models.json.gz'))assert.equal(parent.artifacts[file],value);
}
artifacts[extracted+'/features.json.gz']=x.record.features.sha256;
async function artifact(file,entry){
  artifacts[file]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),entry,file));
}
const frozen=(await artifact(historyModel+'/models.json.gz',parent.model)).trees.plain;
assert.equal(frozen.names.length,128);
async function registration(dir,id){
  const m=await read(dir+'/manifest.json'),b=await read(dir+'/registration-replay.json');
  assert.equal(m.id,id);assert.equal(m.receipt,manifest.receipt);
  for(const key of ['code','revision','receipt','counts','quotas','accounts','games','files',
    ...(id==='D024'?['design','excluded']:[])]){
    assert.deepEqual(m[key],b[key]);
  }
  await locked(m.code,m.revision);
  return m;
}
const old=await registration(originalSource,'D022'),current=await registration(fitSource,'D024');
const inv=await read(fitSource+'/scores.json');
assert.equal(parent.dataset,hash(json(current)));
assert.equal(inv.binding.dataset,parent.dataset);
assert.equal(inv.binding.receipt,manifest.receipt);
assert.equal(parent.collection,inv.id);assert.equal(inv.id,digest(inv.binding));
assert.deepEqual(inv.binding.protocols,protocols);
const fitFile=fitSource+'/fit-nodes19.json.gz';
assert.equal(parent.artifacts[fitFile],inv.files[fitFile].sha256);
const oldTraining=await artifact(originalSource+'/train.json.gz',old.files.train);
const linked=await artifact(fitSource+'/fit.json.gz',current.files.fit);
assert.equal(oldTraining.length,old.files.train.games);
assert.equal(linked.length,current.files.fit.games);
assert.equal(linked.length,1236);
timing.admission=elapsed();

const histories=[],people=new Set(),ids=new Set(),earlier=new Set();
for(let i=0;i<games.length;i+=6){
  const block=games.slice(i,i+6),[g]=block;
  validate(block);
  const accounts=new Set();
  for(const [j,v] of block.entries()){
    assert(!ids.has(v.id));ids.add(v.id);
    for(const p of v.players){
      accounts.add(p.id);
      if(j<3)earlier.add(p.id);
    }
  }
  assert.equal(accounts.size,7);
  for(const id of accounts){assert(!people.has(id));people.add(id);}
  histories.push({fold:g.fold,general:g.sample==='general',ratings:block.map(rating),early:[],late:[]});
}
assert.equal(earlier.size,8860);
assert.equal(people.size,15505);
assert.equal(ids.size,13290);
assert.equal(histories.length,2215);

function features(early,part,entries){
  const before=elapsed();
  let checked=0,decisions=0;
  assert.equal(part.length,6645);
  assert.equal(entries.length,part.length);
  for(const [i,g] of part.entries()){
    const ordinal=Math.floor(i/3),slot=i%3,history=histories[ordinal];
    const expected=games[ordinal*6+(early?0:3)+slot];
    const [signature,packed]=entries[i];
    assert.equal(signature,digest(expected));assert.equal(signature,digest(g));
    assert.equal(g.fold,history.fold);
    const colors=early?g.players.map(p=>p.color):[side(g)];
    const scored=game(Chess,g.moves,g.timeControl,packed,models,colors);
    for(const [j,c] of colors.entries()){
      assert.equal(scored[j].moves.length,g.decisionCounts[c]);
      assert(scored[j].moves.length>=10);
      decisions+=scored[j].moves.length;
    }
    if(early){
      // Original E315 parity sample. The other side is omitted only in games 4–6.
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
        checked++;
      }
      history.early.push({focal:g.players.findIndex(p=>p.id===g.focal),
        rows:g.players.map((p,j)=>({rich:scored[j].rich,ratingTarget:p.rating}))});
    }else history.late.push(scored[0].rich);
    if(i===35)budget(before+(elapsed()-before)*part.length/36);
    if((i+1)%1000===0)console.log(early?'first':'last','games',i+1);
    assert(elapsed()<2700000);
  }
  timing[early?'first':'last']=elapsed()-before;
  return {games:part.length,decisions,checked};
}
const coverage={first:features(true,first,firstScores),last:features(false,last,lastScores)};
assert.equal(coverage.first.checked,45);
const before=elapsed(),{scores,proof}=refit(histories,tree,r=>{
  assert.equal(r.held,443);assert.equal(r.general,300);assert.equal(r.train,10632);
  console.log('Verified held fold',r.fold,r.model);
  if(r.fold===4)budget(before+5*(elapsed()-before));
  assert(elapsed()<2700000);
});
timing.refit=elapsed()-before;
assert.deepEqual(proof,prior.proof);
assert.equal(digest(scores),prior.proof.scores);
const benchmark={coverage,...baseline(scores)};
assert.equal(hash(json(benchmark)),prior.result);
assert.equal(json(benchmark),json(await read(originalStudy+'/train-results.json')));
assert(elapsed()<2700000);
const startedH=elapsed();
const items=records(histories,x.names);
const reference=x.rows.filter(r=>r.role==='fit'&&!r.extra);
const originalRows=items.map((r,i)=>({...r,ratings:histories[i].ratings})).filter(r=>r.fold!==4);
assert.equal(reference.length,1772);assert.equal(originalRows.length,1772);
for(const [i,r] of reference.entries()){
  const row=originalRows[i];
  assert(r.fold===row.fold&&r.y===row.y);
  assert.deepEqual(r.gameY,row.ratings.slice(0,3));
  assert.equal(digest(r.plain),digest(row.first));
  assert.deepEqual(Object.keys(row.first),frozen.names);
}
const supplement=extras(oldTraining,linked,x.rows.filter(r=>r.role==='fit'&&r.extra),people,ids,x.names);
assert.equal(supplement.length,412);
assert.equal(supplement.filter(r=>r.y<800).length,92);
const hf=refitH(items,supplement,frozen,p=>{
  if(p.fold===4)budget(startedH+5*(elapsed()-startedH));
  console.log('Verified H fold',p.fold,p.model);
  assert(elapsed()<2700000);
});
timing.history=elapsed()-startedH;
const rows=scores.map(({general,fold,ratings,direct},i)=>{
  assert(items[i].fold===fold&&items[i].y===ratings[0]);
  assert.equal(general,histories[i].general);
  assert.deepEqual(ratings,histories[i].ratings);
  assert.equal(ratings.length,6);assert.equal(direct.length,6);assert.equal(hf.results[i].length,2);
  assert([...ratings,...direct,...hf.results[i]].every(Number.isFinite));
  return {general,fold,ratings,direct,h:hf.results[i]};
});
const predictions=digest(rows),hPredictions=digest(hf.results);
const effects=await import('./effects.mjs');
const results=await effects.report(rows);
assert.equal(digest(rows),predictions);
for(const scale of ['raw','shown']){
  assert.equal(results[scale].groups.general.n,1500);
  assert.equal(results[scale].groups.below.n,57);
  assert.equal(results[scale].groups.lower.n,284);
}
assert.equal(results.screen.support,false);
assert.equal(results.screen.pass,false);
assert.deepEqual(await configs(),protocols);
await locked(code,revision);
const bytes=json(results);
assert(Buffer.byteLength(bytes)<32*2**20);
const record={stage,revision,task:'train',role:'exposed D017 development, five held-out rotations',
  command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision,
  code,receipt,artifacts,dataset,membership,firstMembership,lastMembership,
  firstCollection:firstInventory.id,lastCollection:lastInventory.id,
  prior:prior.revision,parentAggregate:prior.result,direct:digest(tree),proof,engine:protocols.nodes19,
  supplement:{source:hash(json(old)),registered:parent.dataset,collection:parent.collection,
    features:parent.membership,fit:digest(supplement),n:supplement.length},
  history:digest(frozen),rotations:hf.proof,hPredictions,predictions,seed:297,bootstrap:20000,
  workers:1,node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model,result:hash(bytes)};
assert(elapsed()<2700000);
await save('results',results);
await save('timing',{...timing,durationMs:elapsed(),peakKiB:process.resourceUsage().maxRSS});
await save('run',record);
console.log(out,record.result,elapsed());
