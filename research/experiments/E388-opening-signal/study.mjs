import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fingerprints,hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {fitOnly,checkPair} from '../E378-grid-bound/study.mjs';
import {evidence} from '../E376-grid-coverage/admission.mjs';
import {prefixes,crossfit,evaluate} from './openings.mjs';

const path=n=>'research/experiments/'+n,self=path('E388-opening-signal');
const parent=path('E383-repeat-training'),control=path('E381-peer-tails');
const dataDir='research/datasets/D025-population-histories';
const june=path('E325-population-histories'),direct=path('E315-moves-recognition'),history=path('E321-sf19-histories');
const digest=x=>hash(JSON.stringify(x));
let phase='inputs';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  assert.match(revision,/^[0-9a-f]{40}$/);
  const own=['study.mjs','plan.md','openings.mjs','openings.test.mjs','replay.ps1'];
  const {data,verifyArtifact}=await permission('train');
  const receipt=hash(json(data.receipt));
  assert.equal(data.receipt.purpose,'train');
  const files=(folder,k)=>['','-replay','-results'].map(s=>folder+'/'+k+s+'.json');
  const records=await fingerprints([...files(parent,'train'),...files(control,'train')]);
  await locked(records,revision);
  async function paired(folder,k='train'){
    const [main,replay,result]=files(folder,k),a=await read(main),b=await read(replay);
    checkPair(a,b,receipt,k,records[result]);
    return a;
  }
  const prev=await paired(parent),prior=await paired(control);
  const code={...prev.code,...await fingerprints(own.map(n=>self+'/'+n))};
  await locked(prev.code,prev.revision);await locked(code,revision);
  await locked(prev.records,prev.revision);await locked(prev.records,revision);
  Object.assign(records,prev.records);
  const feats=await paired(june,'features'),b=await paired(direct),h=await paired(history);
  for(const key of ['dataset','membership','collection'])assert.equal(prev[key],feats[key]);
  for(const key of ['dataset','collection'])assert.equal(prior[key],feats[key]);
  assert.equal(prior.receipt,prev.receipt);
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
  archive.rows=fitOnly(archive.rows);
  const {unpack}=await import('../E325-population-histories/inputs.mjs');
  const rows=unpack(archive,true);
  assert.equal(rows.length,10445);
  assert.equal(digest(rows.map(r=>evidence(r,tree,trees.plain))),prev.priorProof.training);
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
    return {y:r.y,B:r.direct[0],current:r.x.single[0].shipped,sample:r.sample,color,slots:prefixes(first.moves,color)};
  });
  assert.equal(people.size,41780);assert.equal(seen.size,31335);
  phase='crossfit and parity';
  const {proof,all}=crossfit(entries);
  const reference=await read(parent+'/train-results.json');
  assert.equal(hash(json(reference)),prev.result);
  for(const {f,fit,held} of reference.counts){
    assert.equal(proof[f].train,fit);assert.equal(proof[f].held,held);
  }
  assert.equal(proof[5].held,445);
  const results=evaluate(all);
  const base=reference.one.vs.B;
  for(const [k,v] of Object.entries(results.general.vsB)){
    assert.equal(v.n,base[k].n);
    for(const m of Object.keys(v.base)){
      assert(Math.abs(v.base[m]-base[k].base[m])<1e-8);
      assert(Math.abs(results.general.vsCurrent[k].base[m]-reference.one.vs.shipped[k].base[m])<1e-8);
    }
  }
  phase='record';
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'first game opening residual, fit-only',
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,artifacts,receipt,priorProof:{base:prev.result,training:prev.priorProof.training,folds:proof,
      enrollment:prior.peerProof.membership,outputs:digest(all)},dataset:prev.dataset,collection:prev.collection,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:'no new searches, E315 SF19 20000 nodes',foldSeed:380,bootstrapSeed:322,result,durationMs};
  const out='research/runs/E388/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<8*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E388 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*E388-.*mjs:\d+/.test(l)).slice(0,4));
  process.exitCode=1;
});
