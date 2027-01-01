import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {posix} from 'node:path';
import os from 'node:os';
import {gzipSync} from 'node:zlib';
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
import {loaded,study,ledger} from './admission.mjs';
import {report,refit} from './effects.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(study,'research/experiments/E361-six-games');
assert.equal(os.availableParallelism(),1);
const direct='research/experiments/E315-moves-recognition';
const original=ledger+'/first3-nodes19.json.gz',recent=study+'/last3-nodes19.json.gz';
const out='research/runs/E361/'+stage;
const save=(name,value)=>writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
const timing={stage};
const elapsed=()=>Date.now()-start;
function budget(estimate){
  assert(Number.isFinite(estimate)&&estimate>=0);
  console.log('Projected cumulative seconds',Math.round(estimate/1000));
  assert(estimate<7200000);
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
await include(study+'/effects.test.mjs');
const files=(dir,keys)=>keys.map(k=>dir+'/'+k);
const code=await fingerprints([...modules,...files(study,['plan.md','analysis.md','replay.ps1','last3-scores.json','last3-verification.json']),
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
    assert(elapsed()<7200000);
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
  assert(elapsed()<7200000);
});
timing.refit=elapsed()-before;
const results={coverage,...report(scores)};
assert.equal(results.groups.general.n,1500);
for(const [k,n] of Object.entries({below:57,lower:284,midLow:583,midHigh:856,upperCombined:435})){
  assert.equal(results.groups[k].n,n);
}
assert.equal(results.screen.status,'unresolved');
assert.deepEqual(await configs(),protocols);
await locked(code,revision);
const bytes=json(results);
assert(Buffer.byteLength(bytes)<32*2**20);
const cache=gzipSync(JSON.stringify(scores));
assert.equal(digest(scores),proof.scores);
await writeFile(out+'/scores.json.gz',cache,{flag:'wx'});
const record={stage,revision,task:'train',scoreCache:hash(cache),role:'exposed D017 development, original five folds',
  command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision,
  code,receipt,artifacts,dataset,membership,firstMembership,lastMembership,
  firstCollection:firstInventory.id,lastCollection:lastInventory.id,
  prior:train.revision,direct:digest(tree),proof,engine:protocols.nodes19,
  seed:297,bootstrap:20000,workers:1,node:process.version,platform:process.platform,
  arch:process.arch,cpu:os.cpus()[0].model,result:hash(bytes)};
assert(elapsed()<7200000);
await save('results',results);
await save('timing',{...timing,durationMs:elapsed(),peakKiB:process.resourceUsage().maxRSS});
await save('run',record);
console.log(out,record.result,elapsed());
