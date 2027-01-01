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
import {verifier} from '../E355-peer-transfer/guards.mjs';
import {study,command,verifyRuns} from './proof.mjs';
import {chronology,each,game,compare,link} from './comparison.mjs';
import {report} from './metrics.mjs';

const [task,stage,revision]=process.argv.slice(2),start=Date.now();
assert(['transfer','legal'].includes(task)&&['main','replay'].includes(stage)&&process.argv.length===5);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(os.availableParallelism(),1);
const exp='research/experiments/',root='research/runs/E384',out=root+'/'+stage;
const e355=exp+'E355-peer-transfer',e299=exp+'E299-independent-ranks';
const d18='research/datasets/D018-independent-ranks',d25='research/datasets/D025-population-histories';
const e335=exp+'E335-peer-confirmation',d26='research/datasets/D026-fresh-confirmation';
const files=(dir,paths)=>paths.map(k=>dir+'/'+k);
const protocols=await configs(),protocolHash=hash(json(protocols)),artifacts={};
const member=games=>hash(json(games.map(g=>hash(json(g)))));

// The runner exports D026 only after the two D018 records match and pass.
// Recheck the admitted pair in the isolated export before opening D026.
const prior=task==='legal'?await verifyRuns(root+'/transfer/main',root+'/transfer/replay',revision,'transfer'):null;
if(prior){
  assert.equal(prior.prior.screen.pass,true);
  assert.equal(prior.record.protocols,protocolHash);
  await locked(prior.record.code,revision);
}
const required=[
  ...files(e355,['test.json','test-replay.json','test-results.json']),
  ...files(e299,['panel.mjs','source.mjs','prior.mjs','test.json','replay.json','results.json']),
  ...files(d18,['test-scores.json','manifest.json','acquisition.json'])];
if(prior)required.push(...files(e335,['panel.mjs','test.json','test-replay.json','test-results.json']),
  ...[d25,d26].flatMap(d=>files(d,['manifest.json','registration-replay.json','scores.json'])));
const paths=new Set([...required,...files(study,['plan.md','replay.ps1','study.mjs','metrics.mjs','comparison.mjs','proof.mjs','study.test.mjs']),
  'lib/chess.js','data/calibration.json','package.json','research/data-policy.mjs','research/fresh-format.mjs']);
for(const path of paths) if(/\.[cm]?js$/.test(path)){
  const src=await readFile(path,'utf8');
  for(const [,file] of src.matchAll(/from\s*['"](\.[^'"]+\.[cm]?js)['"]/g))
    paths.add(posix.join(posix.dirname(path),file));
}
const code=await fingerprints([...paths]);
await locked(code,revision);

function player(Chess,triple,side,rating,sets) {
  const reviews=each(Object.keys(sets),k=>compare(sets[k]));
  const risks=triple.map(g=>audit(Chess,g.moves,side(g)).events.map(e=>!!e.adverse));
  return {general:triple[0].sample==='general',y:rating(triple[0]),...link(sets,reviews,risks,triple.map(result))};
}
async function transfer(){
  const {panel,ledger,rating,side,targets}=await import('../E299-independent-ranks/panel.mjs');
  assert.equal(ledger,d18);
  const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('test');
  assert.equal(data.receipt.purpose,'test');
  assert.equal(manifest.id,'D018');
  assert.deepEqual(manifest.quotas,targets);
  assert.equal(games.length,5160);
  assert.equal(manifest.accounts,6880);
  assert(games.every(g=>g.sourceMonth==='2026-07'));
  for(let i=0;i<games.length;i+=3)chronology(games.slice(i,i+3));
  const inventory=await read(ledger+'/test-scores.json');
  await locked(inventory.binding.code,inventory.session.revision);
  assert.equal(inventory.binding.membership,membership);
  assert.equal(inventory.stage,'test');
  assert.equal(inventory.id,digest(inventory.binding));
  assert.equal(hash(json(manifest)),inventory.binding.dataset);
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.deepEqual(inventory.binding.protocols,protocols);
  const old=await read(e299+'/test.json'),repeat=await read(e299+'/replay.json');
  assert.equal(old.stage,'test');
  assert.equal(repeat.stage,'replay');
  for(const k of ['code','dataset','collection','receipt','artifacts','result']) assert.deepEqual(old[k],repeat[k],k);
  await locked(old.code,old.revision);
  assert.equal(old.receipt,hash(json(data.receipt)));
  assert.equal(old.dataset,inventory.binding.dataset);
  assert.equal(old.collection,inventory.id);
  assert.equal(old.result,hash(json(await read(e299+'/results.json'))));
  const anchor=await matched(e355,'test','test',data.receipt);
  assert.equal(anchor.role,'retrospective transfer on D018');
  assert.equal(anchor.membership,membership);
  assert.equal(anchor.protocols,hash(json(protocols)));
  for(const k of ['dataset','receipt','collection'])assert.equal(anchor[k],old[k]);
  artifacts[ledger+'/test.json.gz']=manifest.file.sha256;
  const builds=['nodes18','nodes19'];
  const coverage={},evidence=each(builds,()=>[]);
  for(const name of builds) {
    const path=ledger+'/test-'+name+'.json.gz';
    assert.equal(old.artifacts[path],inventory.files[path].sha256);
    const rows=await artifact(path,inventory.files[path]);
    assert.equal(rows.length,games.length);
    const {session,inspect,clear}=verifier(Chess);
    coverage[name]=session;
    const before=Date.now();
    for(const [i,g] of games.entries()) {
      const packed=inspect(g,rows[i]),color=side(g);
      const roots=indices(Chess,g)[color];
      session.decisions+=roots.length;
      evidence[name].push(game(roots,roots.map(({ply})=>packed[ply].map(decode))));
      if(i===35) {
        const seconds=(Date.now()-before)*games.length/36000;
        console.log(name,'projected seconds',Math.round(seconds));
        assert(seconds<7200);
      }
      if(!((i+1)%1200)) console.log(name,'games',i+1);
    }
    clear();
    assert.equal(session.decisions,games.reduce((s,g)=>s+g.decisionCounts[side(g)],0));
    assert.equal(session.plies,games.reduce((s,g)=>s+g.moves.length,0));
  }
  for(const [path,h] of Object.entries(artifacts)) assert.equal(anchor.artifacts[path],h);
  assert.deepEqual(coverage,(await read(e355+'/test-results.json')).coverage);
  async function artifact(path,entry) {
    artifacts[path]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  }
  const players=[];
  for(let i=0;i<games.length;i+=3)
    players.push(player(Chess,games.slice(i,i+3),side,rating,each(builds,k=>evidence[k].slice(i,i+3))));
  assert.equal(players.filter(p=>p.general).length,1200);
  assert.equal(players.filter(p=>p.general&&p.y<2000).length,1070);
  return {players,coverage,receipt:data.receipt,proof:{membership,dataset:old.dataset,
    collection:inventory.id,anchor:anchor.result}};
}

async function legal(){
  const ledger=d26,role='test',month='2026-07';
  const {data,verifyArtifact}=await permission('test');
  assert.equal(prior.record.receipt,hash(json(data.receipt)));
  const {Chess}=await import(pinned('lib/chess.js'));
  const {validate,rating,side}=await import('../E335-peer-confirmation/panel.mjs');
  async function artifact(path,entry){
    artifacts[path]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  }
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
  const panel=await roster(ledger,'D026'),{manifest}=panel;
  const earlier=await roster(d25,'D025');
  const inv=await read(ledger+'/scores.json');
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(inv.stage,'collection');
  assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.binding.dataset,hash(json(manifest)));
  assert.equal(inv.binding.receipt,manifest.receipt);
  assert.deepEqual(inv.binding.protocols,protocols);
  const run=await matched(e335,role,role,data.receipt);
  assert.equal(run.dataset,inv.binding.dataset);
  assert.equal(run.collection,inv.id);
  assert.equal(run.protocols,protocolHash);


  const past=await read(d18+'/manifest.json');
  assert.equal(hash(json(past)),prior.record.dataset);
  assert.equal(past.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const previous=await artifact(d18+'/test.json.gz',past.file);
  assert.equal(prior.record.membership,member(previous));
  assert.equal(prior.record.artifacts[d18+'/test.json.gz'],past.file.sha256);
  for(const g of previous) {
    assert(!panel.game(g.id));
    for(const p of g.players)assert(!panel.player(p.id));
  }
  const gPath=ledger+'/'+role+'.json.gz',sPath=ledger+'/'+role+'-nodes19.json.gz';
  assert.equal(run.artifacts[sPath],inv.files[sPath].sha256);
  const games=await artifact(gPath,manifest.files[role]),packed=await artifact(sPath,inv.files[sPath]);
  assert.equal(games.length,24045);
  assert.equal(games.length,manifest.files[role].games);
  assert.equal(packed.length,games.length);
  const membership=member(games);
  assert.equal(membership,run.membership);
  assert.equal(inv.binding.membership,membership);
  assert.notEqual(prior.record.membership,membership);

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
    return game(roots,pairs);
  }
  const {picked,strata}=manifest.design[role],counts=Object.fromEntries(Object.keys(picked).map(k=>[k,0]));
  const ids=new Set(),people=new Set(),players=[],before=Date.now();
  for(let i=0;i<games.length;i+=3) {
    const triple=games.slice(i,i+3),[g]=triple;
    validate(triple);chronology(triple);
    assert.equal(g.sourceMonth,month);assert.equal(g.role,role);
    if(g.sample==='general'){
      assert.equal(g.weight,1);
      assert.equal(g.weight,strata[g.stratum]/picked[g.stratum]);
      counts[g.stratum]++;
    }else assert(g.weight===0&&g.sample==='below'&&rating(g)<800);
    const accounts=new Set();
    for(const v of triple){
      assert.equal(v.weight,g.weight);assert(!ids.has(v.id));ids.add(v.id);
      assert(panel.game(v.id)&&!earlier.game(v.id));
      for(const p of v.players)accounts.add(p.id);
    }
    assert.equal(accounts.size,4);
    for(const p of accounts){
      assert(!people.has(p)&&panel.player(p)&&!earlier.player(p));
      people.add(p);
    }
    players.push(player(Chess,triple,side,rating,{nodes19:triple.map((v,j)=>checkedMoves(v,i+j))}));
    if(i===33){
      const projected=(Date.now()-before)*games.length/36000;
      console.log(month,'projected seconds',Math.round(projected));assert(projected<7200);
    }
    if(!((i+3)%1500))console.log(month,'games',i+3);
  }
  seen.clear();
  assert.deepEqual(counts,picked);
  assert.equal(people.size,4*players.length);
  assert.equal(players.filter(p=>!p.general).length,15);
  assert.equal(coverage.decisions,770383);
  assert.equal(coverage.decisions+coverage.skipped,games.reduce((s,g)=>s+g.moves.length,0));
  const oldResults=await read(e335+'/'+role+'-results.json');
  for(const [k,v] of Object.entries(coverage))assert.equal(oldResults.coverage[k],v,k);
  assert.equal(players.filter(p=>p.general).length,8000);
  return {players,coverage,receipt:data.receipt,proof:{membership,dataset:run.dataset,
    collection:inv.id,anchor:run.result,transfer:prior.proof}};
}

const {players,coverage,receipt,proof}=await (prior?legal():transfer());
const role=prior?'exposed D026 conditional legal check':'exposed D018 reviewer transfer';
const results={role,coverage,...report(players,task)};
const bytes=json(results);
assert(Buffer.byteLength(bytes)<8*2**20);
const meta={stage,task,revision,command:command(task,stage,revision),code,role,...proof,
  artifacts,receipt:hash(json(receipt)),protocols:protocolHash,
  observations:digest(players),seed:384,bootstrap:5000,workers:1,engine:'saved scores only',
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform,
  result:hash(bytes),durationMs:Date.now()-start};
await locked(code,revision);
await mkdir(out,{recursive:true});
for(const [k,value] of Object.entries({run:json(meta),results:bytes,receipt:json(receipt)}))
  await writeFile(out+'/'+k+'.json',value,{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
