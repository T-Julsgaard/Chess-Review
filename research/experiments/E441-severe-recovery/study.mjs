import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {posix} from 'node:path';
import {gzipSync} from 'node:zlib';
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
import {verifyReference} from '../E377-broad-tails/proof.mjs';
import {report} from '../E377-broad-tails/metrics.mjs';
import {study,verifyPeers} from '../E381-peer-tails/proof.mjs';
import {transition,capture} from '../E439-peer-transition/transition.mjs';
import {evaluate} from '../E440-peer-widths/widths.mjs';
import {losses,recovery} from './severe.mjs';
import {assess,lookup} from '../E381-peer-tails/peers.mjs';
import {compare,asPlayers,screen} from '../E381-peer-tails/effects.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(os.availableParallelism(),1);
const task='train',role='cal',month='2026-06';
const root='research/runs/E441',out=root+'/'+stage;
const self='research/experiments/E441-severe-recovery';
const dir='research/experiments/',dataDir='research/datasets/';
const e377=dir+'E377-broad-tails';
const old=dir+'E371-comparable-loss',e348=dir+'E348-response-attribution';
const source=dir+'E325-population-histories',anchor=dir+'E350-peer-tails';
const d17=dataDir+'D017-longer-history',d25=dataDir+'D025-population-histories';
const ledger=d25;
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

const original=await matched(study,task,task,data.receipt);
assert.equal(original.protocols,protocolHash);
const earlier=dir+'E439-peer-transition',widths=dir+'E440-peer-widths';
const parent=await matched(earlier,task,task,data.receipt);
const fixed=await matched(widths,task,task,data.receipt);
assert.equal(parent.original,original.result);
assert.equal(fixed.original,parent.result);
assert.deepEqual(fixed.cache,parent.cache);
const paths=new Set([
  ...records(earlier,task),...records(widths,task),...Object.keys(fixed.code),
  ...files(self,['plan.md','study.mjs','severe.mjs','study.test.mjs','replay.ps1']),
  ...records(study,task),
  ...files(study,['plan.md','study.mjs','peers.mjs','effects.mjs','proof.mjs','study.test.mjs','replay.ps1']),
  ...records(old,'train'),...records(e377,task),...records(dir+'E330-peer-quality','train'),...records(anchor,task),source+'/panel.mjs',
  ...records(e348,'train'),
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
const {validate,rating,side}=await import('../E325-population-histories/panel.mjs');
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
const panel=await roster(ledger,'D025'),{manifest}=panel;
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
  assert.deepEqual(original.reference,evidence);
  return {ref,evidence};
}
const {ref,evidence}=await reference();

await mkdir(out,{recursive:true});
const legacyRun=await matched(e377,task,task,data.receipt);
assert.equal(legacyRun.anchor,run.result);
assert.deepEqual(legacyRun.reference,evidence);
assert.equal(legacyRun.protocols,protocolHash);
function verifier(entries) {
  const seen=new Map(),coverage={decisions:0,skipped:0,queries:0,repeated:0};
  function checked(g,i) {
    const [signature,rows]=entries[i];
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
    const x=measure(roots,pairs);
    const v=losses(pairs);
    assert.equal(x.severe,v.severe);
    assert.equal(x.lostMate,v.lostMate);
    assert.equal(i,profiles.length);
    profiles.push(v);
    return x;
  }
  return {coverage,checked,clear:()=>seen.clear()};
}

const fitIds=new Set(),fitPeople=new Set(),fitHashes=[];
async function training(){
  const baseline=await matched(dir+'E330-peer-quality','train','train',data.receipt);
  assert.equal(baseline.role,'June general fit');
  for(const k of ['dataset','membership','collection','protocols','receipt'])assert.equal(baseline[k],run[k]);
  const fit=await artifact(ledger+'/fit.json.gz',manifest.files.fit);
  assert.equal(fit.length,31335);
  const sample=[],counts=Object.fromEntries(Object.keys(manifest.design.fit.picked).map(k=>[k,0]));

  for(let i=0;i<fit.length;i+=3){
    const games=fit.slice(i,i+3),first=games[0];
    validate(games);
    assert.equal(first.role,'fit');
    assert.equal(first.sourceMonth,'2026-06');
    const accounts=new Set();
    if(first.sample==='general')counts[first.stratum]++;
    else assert(['below','lower'].includes(first.sample));
    for(const g of games){
      assert.equal(g.weight,1);
      assert(!fitIds.has(g.id)&&panel.game(g.id));fitIds.add(g.id);
      for(const p of g.players)accounts.add(p.id);
      const signature=hash(json(g));
      fitHashes.push(signature);
      if(g.sample==='general')sample.push(signature);
    }
    assert.equal(accounts.size,4);
    for(const p of accounts){
      assert(!fitPeople.has(p)&&panel.player(p));fitPeople.add(p);
    }
  }
  assert.equal(sample.length,30000);
  assert.deepEqual(counts,manifest.design.fit.picked);
  const peerProof=original.peerProof;
  assert.equal(peerProof.parent,baseline.result);
  assert.equal(peerProof.membership,hash(json(fitHashes)));
  assert.equal(peerProof.sample,hash(json(sample)));
  const rows=verifyPeers(await readFile(root+'/peers/main.json.gz'),await readFile(root+'/peers/replay.json.gz'),peerProof.entry);
  return {...lookup(rows),peerProof};
}
const {pools,support,peerProof}=await training();
assert.deepEqual(support,peerProof.support);
const gPath=ledger+'/'+role+'.json.gz',sPath=ledger+'/'+role+'-nodes19.json.gz';
assert.equal(run.artifacts[sPath],inv.files[sPath].sha256);
const games=await artifact(gPath,manifest.files[role]),packed=await artifact(sPath,inv.files[sPath]);
assert.equal(games.length,6951);
assert.equal(games.length,manifest.files[role].games);
assert.equal(packed.length,games.length);
const membership=member(games);
let calParent=null;
{
  assert.equal(hash(json([...fitHashes,...games.map(g=>hash(json(g)))])),run.membership);
  const cal=await matched(e348,'train','train',data.receipt);
  assert.equal(cal.membership,membership);
  assert.equal(cal.featureMembership,run.membership);
  assert.equal(cal.dataset,run.dataset);
  assert.equal(cal.collection,run.collection);
  for(const path of [gPath,sPath])assert.equal(cal.artifacts[path],artifacts[path]);
  calParent=cal.result;
}

const details=[],profiles=[];
const {checked,coverage,clear}=verifier(packed);
function checkedMoves(g,i,first) {
  const x=checked(g,i);
  details.push(capture(x,rating(g),ref,pools));
  const observed=assess(x,rating(g),first,ref,pools);
  const {events,...tactics}=audit(Chess,g.moves,side(g));
  assert.equal(events.length,x.n);
  observed.legacy={...observed.legacy,tactics,result:result(g)};
  return observed;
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
  }else throw Error('Not general');
  const accounts=new Set();
  for(const v of triple){
    assert.equal(v.weight,g.weight);assert(!ids.has(v.id)&&!fitIds.has(v.id));ids.add(v.id);
    assert(panel.game(v.id));
    for(const p of v.players)accounts.add(p.id);
  }
  assert.equal(accounts.size,4);
  for(const p of accounts){
    assert(!fitPeople.has(p)&&!people.has(p)&&panel.player(p));
    people.add(p);
  }
  players.push({y:rating(g),stratum:g.stratum,weight:g.weight,games:triple.map((v,j)=>checkedMoves(v,i+j,rating(g)))});
  if(i===33){
    const projected=(Date.now()-before)*games.length/36000;
    console.log(month,'projected seconds',Math.round(projected));assert(projected<7200);
  }
  if(!((i+3)%1500))console.log(month,'games',i+3);
}
clear();
assert.deepEqual(counts,picked);
assert.equal(people.size,4*players.length);
assert.equal(players.filter(p=>p.weight===0).length,0);
assert.equal(coverage.decisions,221646);
assert.equal(coverage.decisions+coverage.skipped,games.reduce((s,g)=>s+g.moves.length,0));
const oldResults=await read(anchor+'/'+task+'-results.json');
for(const [k,v] of Object.entries(coverage))assert.equal(oldResults.coverage[k],v,k);
assert.equal(legacyRun.membership,membership);
const legacy=asPlayers(players,'legacy'),period='june';
assert.equal(digest(legacy),legacyRun.observations);
const check=report(legacy,period),previous=await read(e377+'/'+task+'-results.json');
for(const k of Object.keys(check))assert.deepEqual(check[k],previous[k],k);
assert.deepEqual(previous.coverage,coverage);
const primary=report(asPlayers(players,'peer'),period);
const paired=compare(players,period);
const feasibility=screen(primary,paired,support,period);
const priorResults={role:'June calibration',coverage,peerProof,
  legacy:legacyRun.result,primary,paired,screen:feasibility};
for(const [g,summary] of Object.entries(primary.groups)){
  const point=paired[g].metrics;
  for(const name of ['all.net','exceptional.net','all.cleanerHigh','all.otherLow','supported','lowTwice']){
    assert.equal(point['peer.'+name].n,summary.metrics[name].n);
    assert.equal(point['legacy.'+name].n,check.groups[g].metrics[name].n);
    assert.equal(point['peer.'+name].d,summary.metrics[name].d);
  }
}
assert.equal(hash(json(priorResults)),original.result);
assert.equal(digest(players),original.observations);
assert.equal(details.length,games.length);
assert.equal(membership,original.membership);
assert.equal(hash(JSON.stringify({players,details})),parent.cache.uncompressedSha256);
assert.equal(profiles.length,games.length);
const prior=transition(players,details,paired,support);
assert.equal(hash(json(prior)),parent.result);
const control=evaluate(players,details,prior);
assert.equal(hash(json(control)),fixed.result);
const raw=Buffer.from(JSON.stringify({players,details,profiles})),packedCache=gzipSync(raw);
const cache={bytes:packedCache.length,sha256:hash(packedCache),uncompressedSha256:hash(raw)};
const results=recovery(players,details,profiles,control);
const bytes=json(results);
assert(Buffer.byteLength(bytes)+cache.bytes<16*2**20);
const meta={stage,task,revision,command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
  code,role:'June severe recovery',original:fixed.result,coverage,cache,reference:evidence,
  peerProof,legacy:legacyRun.result,anchor:run.result,calParent,membership,
  artifacts,dataset:run.dataset,collection:inv.id,receipt:hash(json(data.receipt)),protocols:protocolHash,
  observations:digest(players),seed:381,primarySeed:377,bootstrap:5000,workers:1,engine:'saved SF19 observations only',
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform,
  result:hash(bytes),durationMs:Date.now()-start};
assert(meta.durationMs<900000);
await locked(code,revision);
await writeFile(out+'/held.json.gz',packedCache,{flag:'wx'});
for(const [k,value] of Object.entries({run:json(meta),results:bytes,receipt:json(data.receipt)}))
  await writeFile(out+'/'+k+'.json',value,{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
