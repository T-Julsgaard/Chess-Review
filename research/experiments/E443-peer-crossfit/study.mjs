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
import {study,verifyPeers} from '../E381-peer-tails/proof.mjs';
import {capture} from '../E439-peer-transition/transition.mjs';
import {losses} from '../E441-severe-recovery/severe.mjs';
import {evaluate,outside} from './crossfit.mjs';
import {assess,lookup,record} from '../E381-peer-tails/peers.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(os.availableParallelism(),1);
const task='train',role='fit',month='2026-06';
const root='research/runs/E443',out=root+'/'+stage;
const self='research/experiments/E443-peer-crossfit';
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
const parents=['E439-peer-transition','E440-peer-widths','E441-severe-recovery','E442-loss-patterns'];
const provenance={};
for(const name of parents){
  const prior=await matched(dir+name,task,task,data.receipt);
  provenance[name]=prior.result;
}
const paths=new Set([
  ...parents.flatMap(name=>records(dir+name,task)),
  ...files(self,['plan.md','study.mjs','crossfit.mjs','study.test.mjs','replay.ps1']),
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
    const x=measure(roots,pairs),v=losses(pairs);
    assert.equal(x.severe,v.severe);
    assert.equal(x.lostMate,v.lostMate);
    return {x,v};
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
  const groups=[];
  const sample=[],counts=Object.fromEntries(Object.keys(manifest.design.fit.picked).map(k=>[k,0]));

  for(let i=0;i<fit.length;i+=3){
    const games=fit.slice(i,i+3),first=games[0];
    validate(games);
    const fold=parseInt(hash('E443:'+first.focal).slice(0,8),16)%5;
    groups.push({fold,sample:first.sample,start:first.sample==='general'?sample.length:null});
    assert.equal(first.role,role);
    assert.equal(first.sourceMonth,month);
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
  assert.equal(fitPeople.size,41780);
  assert.equal(fitIds.size,31335);
  assert.equal(groups.filter(g=>g.sample==='below').length,76);
  assert.equal(groups.filter(g=>g.sample==='lower').length,369);
  assert.deepEqual(lookup(rows).support,peerProof.support);
  const path=ledger+'/fit-nodes19.json.gz';
  for(const parent of [baseline,original])assert.equal(inv.files[path].sha256,parent.artifacts[path]);
  const entries=await artifact(path,inv.files[path]);
  assert.equal(entries.length,fit.length);
  return {fit,entries,groups,rows,peerProof};
}
const {fit,entries,groups,rows,peerProof}=await training();
const folds=Array.from({length:5},(_,k)=>{
  const included=outside(groups,rows,k);
  const {pools,support}=lookup(included);
  for(const cell of Object.values(support))for(const s of Object.values(cell))assert(s.accounts>=200);
  const held=groups.filter(g=>g.fold===k&&g.sample==='general').length;
  assert.equal(included.length+held*3,30000);
  return {pools,support,held};
});
const {checked,coverage,clear}=verifier(entries);
const players=[],details=[],profiles=[],before=Date.now();
for(const [i,{fold,sample,start:offset}] of groups.entries()){
  const triple=fit.slice(3*i,3*i+3),first=triple[0],y=rating(first);
  const {pools}=folds[fold];
  const games=triple.map((g,j)=>{
    const {x,v}=checked(g,3*i+j);
    if(sample==='general')assert.deepEqual(record(x,rating(g)),rows[offset+j]);
    const seen=assess(x,rating(g),y,ref,pools);
    const {events,...tactics}=audit(Chess,g.moves,side(g));
    assert.equal(events.length,x.n);
    seen.legacy={...seen.legacy,tactics,result:result(g)};
    profiles.push(v);
    details.push(capture(x,rating(g),ref,pools));
    return seen;
  });
  players.push({y,stratum:first.stratum,weight:1,games,fold,sample});
  if(i===11){
    const projected=(Date.now()-before)*fit.length/36000;
    console.log(month,'projected seconds',Math.round(projected));assert(projected<2700);
  }
  if((i+1)%1000===0)console.log(month,'games',3*(i+1));
}
clear();
assert.equal(coverage.decisions+coverage.skipped,fit.reduce((s,g)=>s+g.moves.length,0));
const raw=Buffer.from(JSON.stringify({players,details,profiles})),packedCache=gzipSync(raw);
const cache={bytes:packedCache.length,sha256:hash(packedCache),uncompressedSha256:hash(raw)};
const results={folds:folds.map(({support,held})=>({support,held})),...evaluate(players,details,profiles)};
const bytes=json(results);
assert(Buffer.byteLength(bytes)+cache.bytes<32*2**20);
const meta={stage,task,revision,command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
  code,role:'June fit out-of-fold peer audit',original:original.result,coverage,cache,reference:evidence,
  peerProof,legacy:legacyRun.result,anchor:run.result,provenance,membership:peerProof.membership,
  artifacts,dataset:run.dataset,collection:inv.id,receipt:hash(json(data.receipt)),protocols:protocolHash,
  observations:digest(players),seed:381,foldSeed:'E443:',bootstrap:5000,workers:1,engine:'saved SF19 observations only',
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform,
  result:hash(bytes),durationMs:Date.now()-start};
assert(meta.durationMs<2700000);
await locked(code,revision);
await writeFile(out+'/held.json.gz',packedCache,{flag:'wx'});
for(const [k,value] of Object.entries({run:json(meta),results:bytes,receipt:json(data.receipt)}))
  await writeFile(out+'/'+k+'.json',value,{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
