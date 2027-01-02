import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {inputs,matched,study as prior} from '../E336-direction-risk/inputs.mjs';
import {external} from '../E376-grid-coverage/admission.mjs';
import {observation,digest,eligible,loss} from '../E404-pace-risk/risk.mjs';
import {checkPair} from '../E378-grid-bound/study.mjs';
import {replication,isolated} from '../E419-july-switch/freeze.mjs';
import {self as priorStudy} from '../E419-july-switch/lock.mjs';
import {extract} from './extract.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {join,evaluateSample,relevant} from './sample.mjs';
import {lockedJune,self,june} from './lock.mjs';
import {apply,inputs as prepare} from '../E414-single-player-rank/scale.mjs';
import {evaluate} from '../E414-single-player-rank/metrics.mjs';

let phase='June lock';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  assert.equal(revision,head());
  const {fit,fits,rank,path,development}=await lockedJune();
  const {model}=rank;
  phase='July admission';
  const {data,verifyArtifact,rows,record}=await inputs('test');
  assert.equal(data.receipt.purpose,'test');
  const ledger='research/datasets/D026-fresh-confirmation';
  const {validate,rating,side}=await import('../E335-peer-confirmation/panel.mjs');
  const receipt=hash(json(data.receipt)),artifacts={[path]:fit.model.sha256,[rank.path]:rank.fit.model.sha256,
    [prior+'/holdout.json.gz']:record.features.sha256,...record.artifacts};
  for(const k of ['dataset','membership','collection'])assert.notEqual(record[k],fit[k]);
  const manifest=await read(ledger+'/manifest.json'),repeat=await read(ledger+'/registration-replay.json');
  for(const k of ['code','revision','receipt','counts','quotas','accounts','games','files','design','excluded'])
    assert.deepEqual(manifest[k],repeat[k]);
  assert.equal(hash(json(manifest)),record.dataset);
  const clockStudy='research/experiments/E405-july-pace/test';
  const individual='research/experiments/E414-single-player-rank';
  const original=individual+'/test';
  const switchTest=priorStudy+'/test';
  const sources=[switchTest,june+'/train',original,individual+'/train',clockStudy,priorStudy+'/train',prior+'/holdout',prior+'/train'];
  const records=await fingerprints([...sources.flatMap(p=>['','-replay','-results'].map(s=>p+s+'.json')),
    ledger+'/2026-07-acquisition.json','research/datasets/D024-history-calibration/acquisition.json']);
  const previous=await read(clockStudy+'.json');
  checkPair(previous,await read(clockStudy+'-replay.json'),receipt,'test',records[clockStudy+'-results.json']);
  for(const k of ['dataset','membership','collection'])assert.equal(previous[k],record[k]);
  const reference=await read(original+'.json');
  checkPair(reference,await read(original+'-replay.json'),receipt,'test',records[original+'-results.json']);
  assert.equal(reference.train,rank.fit.result);
  for(const k of ['dataset','membership','collection'])assert.equal(reference[k],record[k]);
  const old=await read(switchTest+'.json');
  checkPair(old,await read(switchTest+'-replay.json'),receipt,'test',records[switchTest+'-results.json']);
  for(const k of ['dataset','membership','collection'])assert.equal(old[k],record[k]);
  assert.equal(old.train,fit.result);
  await locked(old.code,old.revision);
  const own=['lock.mjs','sample.mjs','extract.mjs','confirm.mjs','plan.md','replay.ps1','study.test.mjs'].map(k=>self+'/'+k);
  const code={...fit.code,...record.code,...development.code,...await fingerprints(own)};
  await locked(code,revision);await locked(records,revision);
  async function artifact(file,e){
    artifacts[file]=e.sha256;
    return JSON.parse(verifyArtifact(await readFile(file),e,file));
  }
  async function trained(folder){
    const src='research/experiments/'+folder;
    const r=await matched(src,'train','train',{...data.receipt,purpose:'train'});
    const file=src+'/models.json.gz';
    assert.equal(r.model.sha256,fit.artifacts[file]);
    return artifact(file,r.model);
  }
  const {tree}=await trained('E315-moves-recognition');
  const {trees}=await trained('E321-sf19-histories');
  const games=await artifact(ledger+'/test.json.gz',manifest.files.test);
  const roster=await artifact(ledger+'/roster.json.gz',manifest.excluded);
  const juneFolder='research/datasets/D025-population-histories';
  const past=await read(juneFolder+'/manifest.json');
  assert.equal(hash(json(past)),fit.dataset);
  const juneRoster=await artifact(juneFolder+'/roster.json.gz',past.excluded);
  assert.equal(hash(json(games.map(g=>hash(json(g))))),record.membership);
  assert.equal(games.length,24045);assert.equal(rows.length,8015);
  phase='rosters and forecasts';
  const blocked=new Set(juneRoster.people),blockedGames=new Set(juneRoster.games);
  const seen=new Set(),ids=new Set(),people=[];
  for(const [i,r] of rows.entries()){
    const triple=games.slice(i*3,i*3+3),accounts=new Set();
    validate(triple);
    for(const [j,g] of triple.entries()){
      assert.equal(g.sourceMonth,'2026-07');assert.equal(g.role,'test');
      assert.equal(g.sample,r.sample);assert.equal(rating(g),r.gameY[j]);
      assert.equal(g.decisionCounts[side(g)],r.q[j].n);
      assert(!blockedGames.has(hash('D025:'+g.id))&&!ids.has(g.id));ids.add(g.id);
      for(const p of g.players)accounts.add(p.id);
    }
    assert.equal(accounts.size,4);
    for(const id of accounts){
      assert(!blocked.has(hash('D025:'+id))&&!seen.has(id));seen.add(id);
    }
    if(r.sample!=='general')continue;
    const {B,H,observations}=external(r.x,tree,trees.plain),y=r.gameY[2];
    assert.deepEqual(observations,r.direct);assert.deepEqual(Object.keys(r.x.rich),model.features);
    people.push({i,y,B,H,delta:loss(H,y)-loss(B,y),
      ...observation(B,H,triple[0].timeControl,r.x.rich,r.direct)});
  }
  const sorted=set=>[...set].map(v=>hash('D026:'+v)).sort();
  assert.deepEqual(sorted(ids),roster.games);assert.deepEqual(sorted(seen),roster.people);
  assert.equal(people.length,8000);
  phase='clock alignment and decisions';
  assert.equal(digest(people),previous.estimates);
  assert.equal(digest(people),reference.estimates);
  const bytesIn=await readFile(process.env.E433_JULY);
  assert.equal(bytesIn.length,reference.cache.bytes);
  const pace=JSON.parse(verifyArtifact(bytesIn,reference.cache,'E414/pace.json.gz'));
  assert.equal(digest(pace),reference.pace);
  assert.equal(digest(pace.filter((_,j)=>eligible(people[j]))),previous.pace);
  phase='frozen individual forecasts';
  const {data:prepared,invalid,input}=prepare(people,pace);
  const predictions=apply(model,prepared);
  const baseline={input,invalid,...evaluate(prepared,predictions)};
  assert.equal(input,reference.features);
  assert.equal(hash(json(baseline)),reference.result);
  assert.equal(digest(predictions),reference.predictions);
  phase='replication';
  const combined=prepared.map((r,i)=>{
    const p=predictions[i];
    assert.equal(p.i,r.i);
    return {...r,plain:p.plain.score,pace:p.pace.score};
  });
  const earlier=replication(combined,baseline,fits);
  assert.equal(hash(json(earlier)),old.result);
  assert.equal(digest(earlier.proof),old.decisionProof);
  const decisions=isolated(combined,fits);
  assert.equal(digest(decisions),earlier.proof.decisions);
  phase='material defenses';
  const selected=combined.filter(relevant);
  const extracted=await extract(selected,{verifyArtifact,feats:record,manifest,revision,fit:games,rows,start,artifacts});
  const sample=join(combined,decisions,extracted,earlier.input);
  const [packed,cache]=pack(extracted);
  phase='paired comparison';
  const results={input:digest(extracted),selected:selected.length,...evaluateSample(sample,baseline)};
  assert.equal(results.input,cache.uncompressedSha256);
  const {replicated}=results;
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<2700000);
  const meta={task:'test',stage,revision,role:'July material defense',replicated,
    source:old.result,development:development.result,joined:digest(sample),cache,seed:{paired:432,ordering:401,exchange:322,severe:414,switch:418},
    sourceCache:reference.cache,features:input,decisionProof:old.decisionProof,
    command:'node --max-old-space-size=6144 '+self+'/confirm.mjs '+stage+' '+revision,
    train:fit.result,code,records,artifacts,receipt,dataset:record.dataset,collection:record.collection,
    membership:record.membership,estimates:digest(people),pace:digest(pace),predictions:digest(predictions),
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:'no new searches, E315 SF19 20000 nodes',result,durationMs};
  const out='research/runs/E433/'+stage;
  await mkdir(out,{recursive:true});
  await writeFile(out+'/held.json.gz',packed,{flag:'wx'});
  let bytes=packed.length;
  for(const [k,v] of Object.entries({run:meta,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<8*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E433 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
