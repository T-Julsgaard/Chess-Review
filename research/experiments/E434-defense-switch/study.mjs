import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fingerprints,hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {fitOnly,checkPair} from '../E378-grid-bound/study.mjs';
import {evidence} from '../E376-grid-coverage/admission.mjs';
import {order,band} from '../E346-choice-habits/logit.mjs';
import {parity,separate} from '../E389-visible-reliability/capacity.mjs';
import {evaluate} from '../E396-history-cap/cap.mjs';
import {report as ranks} from '../E398-protected-ranks/ranks.mjs';
import {report as drift} from '../E400-rating-drift/drift.mjs';

import {report as compare} from '../E410-pace-ranges/compare.mjs';
import {report as ordering} from '../E413-rank-pace/assessment.mjs';
import {inputs,crossfit} from '../E414-single-player-rank/scale.mjs';
import {evaluate as measure} from '../E414-single-player-rank/metrics.mjs';
import {report as decompose} from '../E415-direction-costs/paired.mjs';
import {report as agreement} from '../E416-four-forecasts/limits.mjs';
import {report as routing} from '../E417-beginner-routing/route.mjs';
import {nested} from '../E418-switch-benefit/switch.mjs';
import {report as benefit} from '../E418-switch-benefit/score.mjs';
import {opportunity} from '../E418-switch-benefit/switch.mjs';
import {report as compareMaterial,summary as aggregate} from '../E431-stationary-targets/compare.mjs';
import {report as analyze,combine} from '../E432-material-defense/compare.mjs';
import {extract} from '../E432-material-defense/extract.mjs';
import {extended} from './decision.mjs';
import {evaluate as assess} from './evaluate.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {population,eligible} from '../E404-pace-risk/risk.mjs';
import {report} from '../E404-pace-risk/compare.mjs';

const path=n=>'research/experiments/'+n,self=path('E434-defense-switch');
const parent=path('E383-repeat-training'),control=path('E381-peer-tails');
const previous=path('E396-history-cap');
const ranked=path('E398-protected-ranks');
const response=path('E399-score-response');
const labelStudy=path('E400-rating-drift');
const rankedStudy=path('E413-rank-pace');
const individual=path('E414-single-player-rank');
const later=['E415-direction-costs','E416-four-forecasts','E417-beginner-routing','E418-switch-benefit','E431-stationary-targets','E432-material-defense'].map(path);
const timing=path('E410-pace-ranges');
const paceStudy=path('E404-pace-risk');
const model=path('E346-choice-habits');
const dataDir='research/datasets/D025-population-histories';
const june=path('E325-population-histories'),direct=path('E315-moves-recognition'),history=path('E321-sf19-histories');
const digest=x=>hash(JSON.stringify(x));
let phase='inputs';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  assert.match(revision,/^[0-9a-f]{40}$/);
  const own=['study.mjs','plan.md','decision.mjs','evaluate.mjs','study.test.mjs','replay.ps1'];
  const {data,verifyArtifact}=await permission('train');
  const receipt=hash(json(data.receipt));
  assert.equal(data.receipt.purpose,'train');
  const files=(folder,k)=>['','-replay','-results'].map(s=>folder+'/'+k+s+'.json');
  const records=await fingerprints([...later.flatMap(k=>files(k,'train')),...files(individual,'train'),...files(rankedStudy,'train'),...files(timing,'train'),...files(paceStudy,'train'),...files(labelStudy,'train'),...files(response,'train'),...files(ranked,'train'),...files(previous,'train'),...files(parent,'train'),...files(control,'train'),...files(model,'train'),
    dataDir+'/2026-06-acquisition.json','research/datasets/D017-longer-history/acquisition.json']);
  await locked(records,revision);
  async function paired(folder,k='train'){
    const [main,replay,result]=files(folder,k),a=await read(main),b=await read(replay);
    checkPair(a,b,receipt,k,records[result]);
    return a;
  }
  const [costs,limits,routed,old,priorEvents,defense]=await Promise.all(later.map(k=>paired(k)));
  for(const item of [costs,limits,routed,old,priorEvents,defense])await locked(item.code,item.revision);
  const before=await paired(individual);
  await locked(before.code,before.revision);
  const benchmarkStudy=await paired(rankedStudy);
  await locked(benchmarkStudy.code,benchmarkStudy.revision);
  const source=await paired(timing);
  await locked(source.code,source.revision);
  const controls=await paired(paceStudy),label=await paired(labelStudy),priorResponse=await paired(response),rankStudy=await paired(ranked),capStudy=await paired(previous),prev=await paired(parent),prior=await paired(control),choice=await paired(model);
  const additions=['E428-beginner-augmentation/augment.mjs','E428-beginner-augmentation/evaluate.mjs','E429-switch-examples/changes.mjs','E422-upward-repairs/repair.mjs','E349-time-evidence/timing.mjs','E373-expected-choices/expected.mjs',
    'E389-visible-reliability/capacity.mjs'].map(path);
  await locked(capStudy.code,capStudy.revision);
  await locked(rankStudy.code,rankStudy.revision);
  await locked(label.code,label.revision);
  await locked(controls.code,controls.revision);
  additions.push(path('E380-tail-information/quantile.mjs'),path('E386-order-scale/order.mjs'),path('E401-history-order/order.mjs'));
  const code={...defense.code,...priorEvents.code,...old.code,...routed.code,...limits.code,...costs.code,...before.code,...benchmarkStudy.code,...source.code,...controls.code,...label.code,...rankStudy.code,...capStudy.code,...prev.code,...choice.code,...await fingerprints([...own.map(n=>self+'/'+n),...additions])};
  await locked(choice.code,choice.revision);await locked(choice.code,revision);
  await locked(prev.code,prev.revision);await locked(code,revision);
  await locked(prev.records,prev.revision);await locked(prev.records,revision);
  Object.assign(records,prev.records);
  const feats=await paired(june,'features'),b=await paired(direct),h=await paired(history);
  for(const key of ['dataset','membership','collection'])assert.equal(prev[key],feats[key]);
  for(const key of ['dataset','collection'])assert.equal(prior[key],feats[key]);
  assert.equal(prior.receipt,prev.receipt);
  for(const key of ['dataset','membership','collection'])assert.equal(choice[key],feats[key]);
  assert.equal(choice.artifacts[june+'/features.json.gz'],feats.features.sha256);
  assert.equal(choice.seed,346);assert.equal(choice.role,'June fit and calibration only');
  const summary=await read(model+'/train-results.json');
  assert.equal(hash(json(summary)),choice.result);
  const m=await read(dataDir+'/manifest.json'),copy=await read(dataDir+'/registration-replay.json');
  assert.equal(m.id,'D025');
  assert.equal(hash(json(m)),prev.dataset);
  assert.equal(m.receipt,hash(json({...data.receipt,purpose:'collect'})));
  for(const k of ['files','design','games','accounts','code','revision','receipt','excluded'])assert.deepEqual(m[k],copy[k]);
  const artifacts={};
  async function input(p,e,source=prev){
    assert.equal(source.artifacts[p],e.sha256);
    artifacts[p]=e.sha256;
    return JSON.parse(verifyArtifact(await readFile(p),e,p));
  }
  phase='fit inputs';
  const fit=await input(dataDir+'/fit.json.gz',m.files.fit,prior);
  const reserve=await input(dataDir+'/roster.json.gz',m.excluded);
  const {tree}=await input(direct+'/models.json.gz',b.model);
  const {trees}=await input(history+'/models.json.gz',h.model);
  const archive=await input(june+'/features.json.gz',feats.features);
  // E346 halves are based on the original mixed June array positions.
  // Removing calibration must preserve every fit ordinal.
  assert(archive.rows.every((r,i)=>r.role===(i<10445?'fit':'cal')));
  archive.rows=fitOnly(archive.rows);
  const {unpack}=await import('../E325-population-histories/inputs.mjs');
  const rows=unpack(archive,true);
  assert.equal(rows.length,10445);
  assert.equal(digest(rows.map(r=>evidence(r,tree,trees.plain))),prev.priorProof.training);
  const coverage=[0,1].map(f=>[0,1,2].map(k=>{
    const group=rows.filter((r,i)=>(order(i)&1)===f&&band(r.y)===k);
    return {players:group.length,steps:group.reduce((n,r)=>n+r.q.reduce((s,q)=>s+q.n,0),0)};
  }));
  assert.deepEqual(coverage,summary.coverage);
  const signature=games=>hash(json(games.map(g=>hash(json(g)))));
  assert.equal(fit.length,31335);
  assert.equal(signature(fit),prior.peerProof.membership);
  assert.equal(signature(fit.filter(g=>g.sample==='general')),prior.peerProof.sample);
  phase='disjoint ordered triples';
  const seen=new Set(),people=new Set(),reserved=new Set(reserve.games),accounts=new Set(reserve.people);
  assert.equal(reserved.size,m.games);assert.equal(accounts.size,m.accounts);
  const entries=rows.map((r,i)=>{
    const triple=fit.slice(3*i,3*i+3);
    const group=new Set(),first=triple[0];
    for(const [j,g] of triple.entries()){
      assert.equal(g.focal,first.focal);assert.equal(g.timeControl,first.timeControl);
      assert.equal(g.role,'fit');assert.equal(g.sample,r.sample);assert.equal(g.sourceMonth,'2026-06');
      assert(!j||g.at>triple[j-1].at);
      assert(!seen.has(g.id)&&reserved.has(hash('D025:'+g.id)));seen.add(g.id);
      for(const p of g.players)group.add(p.id);
      const p=g.players.find(x=>x.id===g.focal);
      assert.equal(p.rating,r.gameY[j]);assert.equal(g.decisionCounts[p.color],r.q[j].n);
    }
    assert.equal(group.size,4);
    for(const p of group){assert(!people.has(p)&&accounts.has(hash('D025:'+p)));people.add(p);}
    const color=first.players.find(p=>p.id===first.focal).color;
    return {i,y:r.y,B:r.direct[0],S:r.x.single[0].shipped,sample:r.sample,color,control:first.timeControl};
  });
  assert.equal(people.size,41780);assert.equal(seen.size,31335);
  phase='first-game parity';
  const reference=await read(parent+'/train-results.json');
  assert.equal(hash(json(reference)),prev.result);
  const split=separate(entries);
  parity(split,reference);
  phase='third game policy';
  const third=rows.map(r=>({start:r.y,y:r.gameY[2],sample:r.sample,B:r.direct,S:r.x.single[2].shipped}));
  const general=third.filter(r=>r.sample==='general'),other=third.filter(r=>r.sample!=='general');
  assert.equal(general.length,10000);
  assert.equal(other.length,445);
  const benchmark=evaluate(general,other);
  assert.equal(hash(json(benchmark)),capStudy.result);
  assert.equal(digest(third),capStudy.priorProof.outputs);
  assert.deepEqual(artifacts,capStudy.artifacts);
  phase='protected ranks';
  const all=third.map((r,i)=>({...r,H:evidence(rows[i],tree,trees.plain).H}));
  const natural=all.filter(r=>r.sample==='general'),extras=all.filter(r=>r.sample!=='general');
  assert.equal(rankStudy.estimates,digest(all));assert.deepEqual(artifacts,rankStudy.artifacts);
  assert.equal(hash(json(ranks(natural,extras,benchmark.general))),rankStudy.result);
  phase='label interval';
  assert.equal(priorResponse.estimates,digest(all));
  assert.deepEqual(priorResponse.artifacts,artifacts);
  assert.equal(priorResponse.rank,rankStudy.result);
  const histories=all.map((r,i)=>({...r,labels:rows[i].gameY}));
  const previousLabels=drift(histories);
  assert.equal(hash(json(previousLabels)),label.result);
  assert.equal(label.labels,digest(histories));assert.deepEqual(label.artifacts,artifacts);
  assert.equal(previousLabels.grid.total.all.n,10000);
  assert.equal(previousLabels.grid.targeted.below.all.n,76);
  assert.equal(previousLabels.grid.targeted.lower.all.n,369);
  phase='reproduce clock-aware risk';
  const sample=population(histories,rows,fit);
  const bytesIn=await readFile(process.env.E434_CACHE);
  const allPace=JSON.parse(verifyArtifact(bytesIn,source.cache,'E410/pace.json.gz'));
  assert.equal(bytesIn.length,source.cache.bytes);
  assert.equal(hash(bytesIn),source.cache.sha256);
  assert.equal(allPace.length,10000);
  assert(allPace.every(([i],j)=>sample[j].i===i));
  const pace=allPace.filter((_,j)=>eligible(sample[j]));
  assert.equal(hash(json(pace)),controls.cache.uncompressedSha256);
  assert.equal(source.original,controls.result);
  assert.deepEqual(source.sourceCache,controls.cache);
  assert.equal(source.labels,digest(histories));
  const priorRisk=report(sample,pace,previousLabels);
  assert.equal(controls.result,hash(json(priorRisk)));
  assert.equal(controls.fitProof,digest(priorRisk.proof));
  assert.equal(controls.features,priorRisk.input);
  assert.equal(controls.labels,digest(histories));
  assert(priorRisk.pursue);
  phase='paired quantile comparisons';
  const ranges=compare(sample,allPace);
  assert.equal(hash(json(ranges)),source.result);
  assert.equal(digest(ranges.proof),source.fitProof);
  assert.equal(ranges.input,source.features);
  phase='reproduce previous rank audit';
  const rankAudit=ordering(sample,allPace,ranges);
  assert.equal(benchmarkStudy.result,hash(json(rankAudit)));
  assert.equal(benchmarkStudy.fitProof,digest(rankAudit.proof));
  phase='isolated forecasts';
  const {data:prepared,invalid,input:inputHash}=inputs(sample,allPace);
  assert.equal(inputHash,rankAudit.input);
  const {proof,all:trained,predictions}=crossfit(prepared,rankAudit);
  const bundle={...trained.bundle,features:Object.keys(rows[0].x.rich)};
  assert.deepEqual(pack(bundle)[1],before.model);
  const baseline={input:inputHash,invalid,proof,full:trained.proof,...measure(prepared,predictions,rankAudit)};
  assert.equal(hash(json(baseline)),before.result);
  assert.equal(digest(proof),before.fitProof);
  assert.equal(before.features,inputHash);
  phase='direction and capacity';
  const compact=prepared.map(({B,H,y,fold,i},j)=>{
    const p=predictions[j];
    assert.equal(p.i,i);
    return {B,H,y,fold,plain:p.plain.score,pace:p.pace.score};
  });
  assert.deepEqual(pack(compact)[1],costs.cache);
  const direction=decompose(compact,baseline);
  assert.equal(hash(json(direction)),costs.result);
  assert.equal(hash(json(agreement(compact,direction))),limits.result);
  assert.equal(hash(json(routing(compact,direction))),routed.result);
  phase='nested switch';
  const inner=nested(prepared.map((r,j)=>({...r,...compact[j]})),costs.features);
  assert.deepEqual(pack(inner.compact)[1],old.cache);
  const controlResult=benefit(inner.compact,direction,inner.proof);
  assert.equal(hash(json(controlResult)),old.result);
  phase='stationary targets';
  const selected=prepared.filter((r,j)=>{
    const row=inner.compact[j];
    return opportunity(row,row.plain)||opportunity(row,row.pace);
  });
  const bytesEvents=await readFile(process.env.E434_EVENTS);
  const extracted=JSON.parse(verifyArtifact(bytesEvents,defense.cache,'E432/held.json.gz'));
  assert.deepEqual(pack(extracted)[1],defense.cache);
  assert(extracted.every(([i],j)=>i===selected[j].i));
  phase='complete opportunity coverage';
  const existing=new Set(selected.map(r=>r.i));
  const missing=prepared.filter(r=>eligible(r)&&!existing.has(r.i));
  assert.equal(missing.length+selected.length,4241);
  const further=await extract(missing,{verifyArtifact,feats,manifest:m,revision,fit,rows,start,artifacts});
  const counters=extracted.map(([i,games])=>[i,games.map(({defense,...stats})=>{
    assert(defense);return stats;
  })]);
  assert.equal(priorEvents.original,old.result);
  assert.deepEqual(priorEvents.artifacts,artifacts);
  assert.deepEqual(pack(counters)[1],priorEvents.cache);
  const byId=new Map(extracted);
  assert.equal(byId.size,selected.length);
  const held=inner.compact.map((r,j)=>{
    const games=byId.get(prepared[j].i);
    return {...r,j,stats:games?aggregate(games):null,def:games?combine(games):null};
  });

  phase='compare decisions';
  const original={input:digest(counters),selected:selected.length,scores:compareMaterial(held,direction)};
  assert.equal(hash(json(original)),priorEvents.result);
  phase='response ordering';
  const check={input:digest(extracted),selected:selected.length,scores:analyze(held,direction)};
  assert.equal(hash(json(check)),defense.result);
  assert.deepEqual(defense.artifacts,artifacts);
  phase='extended decision training';
  for(const [i,games] of further){
    assert(!byId.has(i));byId.set(i,games);
  }
  assert.equal(byId.size,4241);
  const inputRows=prepared.map((r,j)=>{
    assert.equal(byId.has(r.i),eligible(r));
    return {...r,...compact[j],def:byId.has(r.i)?combine(byId.get(r.i)):null};
  });
  const derived=extended(inputRows,inner.proof);
  const forecasts={original:inner.compact,...derived.held};
  phase='review individual outcomes';
  const [packed,cache]=pack({forecasts,further});
  const scores=assess(forecasts,controlResult);
  const results={input:digest({forecasts,further}),selected:selected.length,extra:further.length,
    proof:derived.proof,scores};
  assert.equal(cache.uncompressedSha256,results.input);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<2700000);
  const record={stage,revision,task:'train',role:'June defense switch',original:defense.result,eventCache:defense.cache,sourceCache:source.cache,cache,fitProof:digest(derived.proof),features:results.input,drift:label.result,labels:digest(histories),response:priorResponse.result,rank:rankStudy.result,estimates:digest(all),cap:capStudy.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,artifacts,receipt,priorProof:{base:prev.result,training:prev.priorProof.training,
      enrollment:prior.peerProof.membership,outputs:digest(third),policy:choice.result,coverage},
    dataset:prev.dataset,collection:prev.collection,membership:prev.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:'no new searches, E315 SF19 20000 nodes',seed:{pairs:432,control:431,switch:418,direction:415,severe:414,ordering:401,exchange:322,bootstrap:410,fold:"E404:"},result,durationMs};
  const out='research/runs/E434/'+stage;
  await mkdir(out,{recursive:true});
  await writeFile(out+'/held.json.gz',packed,{flag:'wx'});
  let bytes=packed.length;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<12*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E434 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*E434-.*mjs:\d+/.test(l)).slice(0,4));
  process.exitCode=1;
});
