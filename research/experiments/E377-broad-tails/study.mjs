import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {posix} from 'node:path';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {key,skip} from '../E314-fresh-800/sparse.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {index,measure} from '../E371-comparable-loss/loss.mjs';
import {study,command,verifyRuns,verifyReference} from './proof.mjs';
import {report,status,describe} from './metrics.mjs';

const [task,stage,revision]=process.argv.slice(2),start=Date.now();
assert(['train','test'].includes(task)&&['main','replay'].includes(stage)&&process.argv.length===5);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(os.availableParallelism(),1);
const june=task==='train',role=june?'cal':'test',month=june?'2026-06':'2026-07';
const root='research/runs/E377',out=root+'/'+stage;
const dir='research/experiments/',dataDir='research/datasets/';
const old=dir+'E371-comparable-loss',e348=dir+'E348-response-attribution';
const source=dir+(june?'E325-population-histories':'E335-peer-confirmation');
const anchor=june?dir+'E350-peer-tails':source;
const d17=dataDir+'D017-longer-history',d25=dataDir+'D025-population-histories';
const ledger=june?d25:dataDir+'D026-fresh-confirmation';
const files=(dir,paths)=>paths.map(k=>dir+'/'+k);
const records=(dir,name)=>files(dir,['','-replay','-results'].map(s=>name+s+'.json'));
const {data,verifyArtifact}=await permission(task);
const trainReceipt={...data.receipt,purpose:'train'};
const protocols=await configs(),protocolHash=hash(json(protocols));
const artifacts={};
async function artifact(path,entry){
  artifacts[path]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(path),entry,path));
}

// No July artifact is opened until both June records and payloads agree.
const prior=june?null:await verifyRuns(root+'/june/main',root+'/june/replay',revision,'train');
if(prior){
  assert.equal(prior.record.receipt,hash(json(trainReceipt)));
  assert.equal(prior.record.protocols,protocolHash);
  await locked(prior.record.code,revision);
}
const paths=new Set([
  ...files(study,['plan.md','study.mjs','metrics.mjs','proof.mjs','study.test.mjs','replay.ps1']),
  ...records(old,'train'),...records(anchor,task),source+'/panel.mjs',
  ...(june?records(e348,'train'):[...records(old,'control'),...records(old,'human')]),
  ...files(d17,['manifest.json','first3-scores.json']),
  ...files(d25,['manifest.json','registration-replay.json','scores.json']),
  ...files(ledger,['manifest.json','registration-replay.json','scores.json']),
  'lib/chess.js','data/calibration.json','package.json','research/data-policy.mjs','research/fresh-format.mjs'
]);
for(const path of paths) if(/\.[cm]?js$/.test(path)){
  const src=await readFile(path,'utf8');
  for(const [,file] of src.matchAll(/from\s*['"](\.[^'"]+\.[cm]?js)['"]/g))
    paths.add(posix.join(posix.dirname(path),file));
}
const code=await fingerprints([...paths]);
await locked(code,revision);
const {Chess}=await import(pinned('lib/chess.js'));
const {validate,rating,side}=june?await import('../E325-population-histories/panel.mjs'):
  await import('../E335-peer-confirmation/panel.mjs');
const member=games=>hash(json(games.map(g=>hash(json(g)))));

async function roster(path,id) {
  const m=await read(path+'/manifest.json'),repeat=await read(path+'/registration-replay.json');
  assert.equal(m.id,id);
  await locked(m.code,m.revision);
  for(const k of ['code','revision','receipt','counts','quotas','accounts','games','files','design','excluded'])
    assert.deepEqual(m[k],repeat[k],k);
  assert.equal(m.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const reserve=await artifact(path+'/roster.json.gz',m.excluded);
  const games=new Set(reserve.games),people=new Set(reserve.people);
  assert.equal(games.size,m.games);assert.equal(people.size,m.accounts);
  return {manifest:m,game:x=>games.has(hash(id+':'+x)),player:x=>people.has(hash(id+':'+x))};
}
const panel=await roster(ledger,june?'D025':'D026'),{manifest}=panel;
const earlier=june?null:await roster(d25,'D025');
const inv=await read(ledger+'/scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.stage,'collection');
assert.equal(inv.id,digest(inv.binding));
assert.equal(inv.binding.dataset,hash(json(manifest)));
assert.equal(inv.binding.receipt,manifest.receipt);
assert.deepEqual(inv.binding.protocols,protocols);
const run=await matched(anchor,task,task,data.receipt);
assert.equal(run.dataset,inv.binding.dataset);
assert.equal(run.collection,inv.id);
assert.equal(run.protocols,protocolHash);

async function reference() {
  const r=await matched(old,'train','train',trainReceipt);
  assert.equal(r.role,'D017 general first three only');
  assert.equal(r.protocols,protocolHash);
  const summary=await read(old+'/train-results.json');
  assert.deepEqual(summary.reference,r.reference);
  const manifest=await read(d17+'/manifest.json'),inventory=await read(d17+'/first3-scores.json');
  assert.equal(manifest.id,'D017');assert.equal(manifest.role,'development');
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(r.dataset,hash(json(manifest)));
  assert.equal(inventory.id,digest(inventory.binding));
  assert.equal(inventory.id,r.collection);
  assert.equal(inventory.binding.membership,r.membership);
  assert.equal(inventory.binding.dataset,r.dataset);
  assert.deepEqual(inventory.binding.protocols,protocols);
  const path=d17+'/development.json.gz';
  assert.equal(r.artifacts[path],manifest.file.sha256);
  const games=await artifact(path,manifest.file);
  assert.equal(games.length,13290);
  const half=games.filter((_,i)=>i%6<3),general=half.filter(g=>g.sample==='general');
  assert.equal(member(half),r.membership);
  assert.equal(member(general),r.sample);
  assert.equal(general.length,4500);
  assert.equal(new Set(general.map(g=>g.focal)).size,1500);
  for(const g of games){
    assert(!panel.game(g.id));
    for(const p of g.players)assert(!panel.player(p.id));
  }
  const bytes=await readFile(root+'/reference/main.json.gz');
  const second=await readFile(root+'/reference/replay.json.gz');
  const ref=index(verifyReference(bytes,second,r));
  for(const k of ['wdl','curve']){
    const s=summary.support.nodes19[k];
    assert.equal(ref[k].length,s.accounts);
    assert.equal(ref[k].flat().length,s.games);
    assert(ref[k].length>=200);
  }
  const evidence={parent:r.result,entry:r.reference,membership:r.membership,collection:r.collection,sample:r.sample};
  if(prior)assert.deepEqual(prior.record.reference,evidence);
  return {ref,evidence};
}
const {ref,evidence}=await reference();

async function inherited() {
  const control=await matched(old,'control','control',trainReceipt);
  const human=await matched(old,'human','human',data.receipt);
  for(const r of [control,human]){
    assert.equal(r.train.result,evidence.parent);
    assert.deepEqual(r.train.reference,evidence.entry);
    assert.equal(r.protocols,protocolHash);
  }
  const c=await read(old+'/control-results.json'),h=(await read(old+'/human-results.json')).primary;
  const checks={noFlips:h.unmatched.flips===0};
  for(const [a,b] of [['nodes18','nodes19'],['nodes19','nodes18']]){
    checks[a+'Cross']=c[a].unmatched.flags.high.from[b].flags>=18;
    assert.equal(c[a].unmatched.games,24);
  }
  for(const tail of ['high','low']){
    const f=h.unmatched.flags[tail];
    checks[tail+'Players']=f.from.nodes18.players>=40&&f.from.nodes19.players>=40?true:null;
    checks[tail+'Agreement']=f.agreement===null?null:f.agreement>=.70;
    const ci=h.intervals[tail+'.unmatched.agreement'].ci;
    checks[tail+'Lower']=ci?ci[0]>.60:null;
  }
  return {control:control.result,human:human.result,screen:status(checks)};
}

const gPath=ledger+'/'+role+'.json.gz',sPath=ledger+'/'+role+'-nodes19.json.gz';
assert.equal(run.artifacts[sPath],inv.files[sPath].sha256);
const games=await artifact(gPath,manifest.files[role]),packed=await artifact(sPath,inv.files[sPath]);
assert.equal(games.length,june?6951:24045);
assert.equal(games.length,manifest.files[role].games);
assert.equal(packed.length,games.length);
const membership=member(games);
let calParent=null;
if(june){
  const cal=await matched(e348,'train','train',data.receipt);
  assert.equal(cal.membership,membership);
  assert.equal(cal.featureMembership,run.membership);
  assert.equal(cal.dataset,run.dataset);
  assert.equal(cal.collection,run.collection);
  for(const path of [gPath,sPath])assert.equal(cal.artifacts[path],artifacts[path]);
  calParent=cal.result;
}else{
  assert.equal(membership,run.membership);
  assert.equal(inv.binding.membership,membership);
  assert.notEqual(prior.record.membership,membership);
  assert.equal(prior.record.dataset,hash(json(earlier.manifest)));
}

const seen=new Map(),coverage={decisions:0,skipped:0,queries:0,repeated:0};
function checkedMoves(g,i) {
  const [signature,rows]=packed[i];
  assert.equal(signature,digest(g));
  assert.equal(rows.length,g.moves.length);
  const color=side(g),roots=indices(Chess,g)[color],pairs=[];
  const board=new Chess(),history=[];
  for(const [j,pair] of rows.entries()){
    const played=g.moves[j];
    if(roots[pairs.length]?.ply===j){
      const decoded=pair.map(decode);
      verifyLegal(board,decoded,played);
      pairs.push(decoded);
      coverage.decisions++;
      for(const [k,r] of decoded.entries()){
        const token=key(history,k?played:null);
        coverage.queries++;
        if(seen.has(token)){assert.deepEqual(seen.get(token),r);coverage.repeated++;}
        else seen.set(token,r);
      }
    }else{
      skip(board,pair,played);
      coverage.skipped++;
    }
    history.push(played);
  }
  assert.equal(roots.length,pairs.length);
  const observed=describe(measure(roots,pairs),ref);
  const {events,...tactics}=audit(Chess,g.moves,color);
  assert.equal(events.length,pairs.length);
  return {...observed,tactics,result:result(g)};
}
const {picked,strata}=manifest.design[role],counts=Object.fromEntries(Object.keys(picked).map(k=>[k,0]));
const ids=new Set(),people=new Set(),players=[],before=Date.now();
for(let i=0;i<games.length;i+=3) {
  const triple=games.slice(i,i+3),[g]=triple;
  validate(triple);
  assert.equal(g.sourceMonth,month);assert.equal(g.role,role);
  if(g.sample==='general'){
    assert.equal(g.weight,strata[g.stratum]/picked[g.stratum]);
    counts[g.stratum]++;
  }else assert(!june&&g.weight===0&&g.sample==='below'&&rating(g)<800);
  const accounts=new Set();
  for(const v of triple){
    assert.equal(v.weight,g.weight);assert(!ids.has(v.id));ids.add(v.id);
    assert(panel.game(v.id)&&!earlier?.game(v.id));
    for(const p of v.players)accounts.add(p.id);
  }
  assert.equal(accounts.size,4);
  for(const p of accounts){
    assert(!people.has(p)&&panel.player(p)&&!earlier?.player(p));
    people.add(p);
  }
  players.push({y:rating(g),stratum:g.stratum,weight:g.weight,games:triple.map((v,j)=>checkedMoves(v,i+j))});
  if(i===33){
    const projected=(Date.now()-before)*games.length/36000;
    console.log(month,'projected seconds',Math.round(projected));assert(projected<7200);
  }
  if(!((i+3)%1500))console.log(month,'games',i+3);
}
seen.clear();
assert.deepEqual(counts,picked);
assert.equal(people.size,4*players.length);
assert.equal(players.filter(p=>p.weight===0).length,june?0:15);
assert.equal(coverage.decisions,june?221646:770383);
assert.equal(coverage.decisions+coverage.skipped,games.reduce((s,g)=>s+g.moves.length,0));
const oldResults=await read(anchor+'/'+task+'-results.json');
for(const [k,v] of Object.entries(coverage))assert.equal(oldResults.coverage[k],v,k);
const results={role:june?'exposed June calibration':'exposed July histories',coverage,...report(players,june?'june':'july')};
assert(Math.abs(results.groups.general.weight-8000)<1e-6);
const u=results.groups.under2000;
for(const k of ['all','same','exceptional']){
  assert.equal(u.metrics[k+'.net'].players,oldResults.groups.under2000[k].eligible.n,k);
}
if(!june){
  results.inherited=await inherited();
  results.combined={june:prior.prior.screen.pass,july:results.screen.pass,prior:results.inherited.screen.pass};
  results.combined.pass=Object.values(results.combined).every(Boolean);
}
const bytes=json(results);
assert(Buffer.byteLength(bytes)<8*2**20);
const meta={stage,task,revision,command:command(task,stage,revision),code,role:results.role,
  reference:evidence,juneProof:prior?.proof??null,anchor:run.result,calParent,membership,
  artifacts,dataset:run.dataset,collection:inv.id,receipt:hash(json(data.receipt)),protocols:protocolHash,
  observations:digest(players),seed:377,bootstrap:5000,workers:1,engine:'saved SF19 observations only',
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform,
  result:hash(bytes),durationMs:Date.now()-start};
await locked(code,revision);
await mkdir(out,{recursive:true});
for(const [k,value] of Object.entries({run:json(meta),results:bytes,receipt:json(data.receipt)}))
  await writeFile(out+'/'+k+'.json',value,{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
