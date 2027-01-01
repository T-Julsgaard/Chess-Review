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
import {game,forecast} from '../E315-moves-recognition/model.mjs';
import {soften} from '../E313-narrow-peers/model.mjs';
import {contextualRating,ratingGameQuality,movesOnlyRating} from '../../../lib/public-scoring.js';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {key,skip} from '../E314-fresh-800/sparse.mjs';
import {score,qualities} from '../E330-peer-quality/quality.mjs';
import {study,command,chunk,checkpoints} from './proof.mjs';
import {report,replicate} from './metrics.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(os.availableParallelism(),1);
const cap=7200;
function budget(){assert(Date.now()-start<cap*1000,'E387 stage time limit reached');}
const exp='research/experiments/',out='research/runs/E387/'+stage;
const e335=exp+'E335-peer-confirmation',e341=exp+'E341-move-response';
const e330=exp+'E330-peer-quality',e313=exp+'E313-narrow-peers',e315=exp+'E315-moves-recognition';
const e283=exp+'E283-performance-review',e284=exp+'E284-high-ratings';
const ledger='research/datasets/D026-fresh-confirmation',d25='research/datasets/D025-population-histories';
const files=(dir,paths)=>paths.map(k=>dir+'/'+k);
const records=(dir,name)=>files(dir,['','-replay','-results'].map(s=>name+s+'.json'));
const role='test',artifacts={};
const {data,verifyArtifact}=await permission(role);
const protocols=await configs(),protocolHash=hash(json(protocols));
const training={...data.receipt,purpose:'train'};
const paths=new Set([
  ...files(study,['plan.md','study.mjs','metrics.mjs','proof.mjs','study.test.mjs','replay.ps1']),
  ...records(e335,role),...records(e341,role),e335+'/panel.mjs',
  ...[ledger,d25].flatMap(d=>files(d,['manifest.json','registration-replay.json','scores.json'])),
  ...records(e315,'train'),...records(e330,'train'),...files(e313,['train.json','replay.json']),
  e283+'/train.json',e284+'/train.json',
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
const first=await matched(e341,role,role,data.receipt);
for(const k of ['dataset','collection','membership','protocols','receipt'])assert.equal(first[k],run[k]);
const old=await read(e335+'/test-results.json'),response=await read(e341+'/test-results.json');
const gPath=ledger+'/test.json.gz',sPath=ledger+'/test-nodes19.json.gz';
const games=await artifact(gPath,manifest.files.test),entries=await artifact(sPath,inv.files[sPath]);
assert.equal(games.length,24045);
assert.equal(games.length,manifest.files.test.games);
assert.equal(entries.length,games.length);
const membership=hash(json(games.map(g=>hash(json(g)))));
assert.equal(membership,run.membership);
assert.equal(inv.binding.membership,membership);

const {picked,strata}=manifest.design.test;
const counts=Object.fromEntries(Object.keys(picked).map(k=>[k,0])),ids=new Set(),people=new Set();
for(let i=0;i<games.length;i+=3){
  const triple=games.slice(i,i+3),[g]=triple;
  validate(triple);
  assert.equal(g.sourceMonth,'2026-07');assert.equal(g.role,role);
  if(g.sample==='general'){
    assert.equal(g.weight,1);assert.equal(picked[g.stratum],strata[g.stratum]);
    counts[g.stratum]++;
  }else assert(g.sample==='below'&&rating(g)<800&&g.weight===0);
  const accounts=new Set();
  for(const [j,v] of triple.entries()){
    assert.equal(v.weight,g.weight);
    assert(!ids.has(v.id)&&panel.game(v.id)&&!earlier.game(v.id));ids.add(v.id);
    assert.equal(entries[i+j][0],digest(v));
    for(const p of v.players)accounts.add(p.id);
  }
  assert.equal(accounts.size,4);
  for(const id of accounts){
    assert(!people.has(id)&&panel.player(id)&&!earlier.player(id));people.add(id);
  }
}
assert.deepEqual(counts,picked);
assert.equal(people.size,4*8015);
assert.equal(games.filter(g=>g.weight===0).length,45);

const cal=await read('data/calibration.json');
async function fitted(dir,paired=false){
  const r=paired?await matched(dir,'train','train',training):await read(dir+'/train.json');
  assert.equal(r.receipt,hash(json(training)));
  await locked(r.code,r.revision);
  if(dir===e313){
    const repeat=await read(e313+'/replay.json');
    for(const k of ['code','inputs','model','receipt','result'])assert.deepEqual(r[k],repeat[k],k);
  }
  if(dir===e330){
    assert.notEqual(r.dataset,run.dataset);assert.notEqual(r.membership,membership);
    assert.equal(r.dataset,hash(json(earlier.manifest)));
  }
  return artifact(dir+'/models.json.gz',r.model);
}
const e3=await fitted(e283),e4=await fitted(e284),single=await fitted(e315,true);
const models=await fitted(e313),reference=await fitted(e330,true);
assert.equal(reference.length,30000);
for(const path of [sPath,...[e313,e330,e315,e283,e284].map(d=>d+'/models.json.gz')]){
  assert.equal(first.artifacts[path],artifacts[path],path);
  if(path in run.artifacts)assert.equal(run.artifacts[path],artifacts[path],path);
}
const pool={bandwidth:200,peers:reference.map(r=>({rating:r.rating,weight:1,quality:r.rms}))};
const meta={stage,task:role,revision,command:command(stage,revision),code,
  role:'exposed July D026 visibility diagnostic',seed:null,workers:1,chunk,cap,
  engine:'frozen nodes19, no new searches',protocols:protocolHash,
  receipt:hash(json(data.receipt)),dataset:run.dataset,collection:inv.id,membership,artifacts,
  previous:{e335:run.result,e341:first.result},
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform};
const cache=await checkpoints(stage,hash(json(meta)),games.length/3);
const seen = new Map(), coverage = {decisions:0,skipped:0,queries:0,repeated:0,first:0};
function checkedMoves(g, i) {
  const [signature,packed] = entries[i];
  assert.equal(signature,digest(g));
  assert.equal(packed.length,g.moves.length);
  const roots = indices(Chess,g)[side(g)], selected = new Set(roots.map(r => r.ply));
  const b = new Chess(), history = [];
  for (const [j,pair] of packed.entries()) {
    const played = g.moves[j];
    if (selected.has(j)) {
      const decoded = pair.map(decode);
      verifyLegal(b,decoded,played);
      coverage.decisions++;
      for (const [k,r] of decoded.entries()) {
        const token = key(history,k ? played : null);
        coverage.queries++;
        if (seen.has(token)) {
          assert.deepEqual(seen.get(token),r);
          coverage.repeated++;
        } else seen.set(token,r);
      }
    } else {
      skip(b,pair,played);
      coverage.skipped++;
    }
    history.push(played);
  }
  if(i%3===0)coverage.first+=roots.length;
  return decisions(packed,roots,g.moves,cal.quality);
}


function estimate(i,checked) {
  const g=games[i],y=rating(g),initial=rating(games[i-i%3]);
  const [{moves,rich}]=game(Chess,g.moves,g.timeControl,entries[i][1],{cal,e3,e4},[side(g)]);
  assert.equal(checked.length,moves.length);
  for(const [j,row] of checked.entries())for(const k of Object.keys(row))assert.equal(moves[j][k],row[k]);
  const shipped=movesOnlyRating(moves,cal.movesOnly.sf19.model);
  assert.equal(shipped,rich.shipped);
  const {direct}=forecast(single,rich);
  const peer=contextualRating(y,ratingGameQuality(moves),moves.length,cal.context.sf19.model);
  const peers=peer?.adjusted?peer.rating:null;
  const actual=score(moves,y,models,cal,reference);
  const fixed=initial===y?actual:score(moves,initial,models,cal,reference);
  let rms=null;
  if(actual){
    const rank=contextualRating(y,qualities(moves).rms,moves.length,pool);
    assert(rank?.adjusted);
    rms=soften(y,rank.rating);
    assert.equal(display(y),actual.account);
    assert.equal(display(peers),actual.shipped);
    assert.equal(display(rms),actual.rms);
  }
  return {y,peers,moves:shipped,direct,rms,common:!!(actual&&fixed)};
}

const players=[],before=Date.now();
let pilotSeconds=null;
for(let offset=0;offset<games.length/3;offset+=chunk){
  const n=Math.min(chunk,games.length/3-offset);
  // Recheck legality and duplicate queries across the whole archive, also on
  // resume. Cache only the more expensive model reconstruction and rendering.
  const check=(j,k)=>{
    const i=3*(offset+j)+k;
    return checkedMoves(games[i],i);
  };
  if(offset/chunk<cache.resumed)for(let j=0;j<n;j++){
    budget();
    for(let k=0;k<3;k++)check(j,k);
  }
  const block=await cache.next((at,size)=>{
    assert.equal(at,offset);assert.equal(n,size);
    const rows=[];
    for(let j=0;j<size;j++){
      budget();
      const i=3*(at+j);
      rows.push({general:games[i].weight===1,games:[0,1,2].map(k=>estimate(i+k,check(j,k)))});
      if(!offset&&j===11){
        pilotSeconds=(Date.now()-before)*games.length/36000;
        console.log('Projected seconds',Math.round(pilotSeconds));
        assert(pilotSeconds<cap,'Pilot over budget');
      }
    }
    return rows;
  });
  assert.equal(block.length,n);
  for(const [j,p] of block.entries()){
    const i=3*(offset+j);
    assert.equal(p.general,games[i].weight===1);
    assert.deepEqual(p.games.map(g=>g.y),games.slice(i,i+3).map(rating));
  }
  players.push(...block);
  console.log('Verified players',players.length,'of',games.length/3,'elapsed seconds',Math.round((Date.now()-start)/1000));
}
seen.clear();
meta.chain=cache.finish();meta.resumed=cache.resumed;meta.pilotSeconds=pilotSeconds;
assert.equal(coverage.first,255827);
assert.equal(coverage.first,response.coverage.decisions);
for(const k of ['decisions','queries','skipped','repeated'])assert.equal(coverage[k],old.coverage[k],k);
assert.equal(coverage.decisions,770383);
assert.equal(coverage.decisions+coverage.skipped,games.reduce((s,g)=>s+g.moves.length,0));
const primary=players.filter(p=>p.general&&p.games[0].y<2000).map(p=>p.games);
assert.equal(primary.length,7201);
const replay=replicate(primary,old.groups.under2000.bins.overall);
const results={role:meta.role,coverage,replay,...report(players)};
assert.equal(results.groups.general.players,8000);
const bytes=json(results);
assert(Buffer.byteLength(bytes)<8*2**20);
meta.observations=digest(players);
meta.result=hash(bytes);
await locked(code,revision);
budget();
meta.durationMs=Date.now()-start;
await mkdir(out,{recursive:true});
for(const [k,value] of Object.entries({run:json(meta),results:bytes,receipt:json(data.receipt)}))
  await writeFile(out+'/'+k+'.json',value,{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
