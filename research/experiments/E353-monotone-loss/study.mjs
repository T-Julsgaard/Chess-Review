import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {posix} from 'node:path';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {key,skip} from '../E314-fresh-800/sparse.mjs';
import {ledger,side,rating,validate} from '../E325-population-histories/panel.mjs';
import {study as prior,matched,unpack} from '../E325-population-histories/inputs.mjs';
import {rescore} from './rescore.mjs';
import {fit,verify} from './model.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {report} from './metrics.mjs';

const [task,stage,revision]=process.argv.slice(2),start=Date.now();
assert.match(revision,/^[0-9a-f]{40}$/);
assert(task==='train'&&['main','replay'].includes(stage)&&process.argv.length===5);
const study='research/experiments/E353-monotone-loss';
const {data,verifyArtifact}=await permission('train');
const receipt=hash(json(data.receipt));
const record=await matched(prior,'features','features',data.receipt);
// Include transitive local source modules in addition to the upstream
// receipts. The dynamically loaded snapshot is checked by permission().
const files=new Set();
async function include(file){
  if(files.has(file))return;
  assert(!file.startsWith('../')&&!posix.isAbsolute(file));
  files.add(file);
  const source=await readFile(file,'utf8');
  for(const [,name] of source.matchAll(/from\s*['"](\.[^'"]+\.(?:mjs|js|cjs))['"]/g)){
    await include(posix.join(posix.dirname(file),name));
  }
}
await include(study+'/study.mjs');
await include(study+'/controls.test.mjs');
const code=await fingerprints([...new Set([...Object.keys(record.code),...files,
  'package.json','tools/calibration/engine-host.cjs',
  ...['plan.md','study.mjs','rescore.mjs','model.mjs','metrics.mjs','controls.test.mjs','replay.ps1']
    .map(k=>study+'/'+k),
  ...['features.json','features-replay.json','features-results.json','inputs.mjs'].map(k=>prior+'/'+k),
  ...['E341-move-response/metrics','E324-peer-visibility/metrics','E314-fresh-800/sparse',
    'E291-error-direction/base','E284-high-ratings/source','E289-beginner-validation/tactics'].map(k=>'research/experiments/'+k+'.mjs')])]);
await locked(code,revision);
const manifest=await read(ledger+'/manifest.json'),replay=await read(ledger+'/registration-replay.json');
assert.equal(manifest.id,'D025');
await locked(manifest.code,manifest.revision);
for(const k of ['code','revision','receipt','counts','quotas','accounts','games','files','design','excluded'])
  assert.deepEqual(manifest[k],replay[k]);
assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
const inv=await read(ledger+'/scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.stage,'collection');
assert.equal(inv.id,digest(inv.binding));
assert.equal(inv.binding.dataset,hash(json(manifest)));
assert.equal(inv.binding.receipt,manifest.receipt);
assert.deepEqual(inv.binding.protocols,await configs());
assert.equal(record.collection,inv.id);
assert.equal(record.dataset,inv.binding.dataset);

const artifacts={};
async function artifact(file,entry){
  artifacts[file]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),entry,file));
}
async function trained(name){
  const folder='research/experiments/'+name,file=folder+'/models.json.gz';
  const fit=name.startsWith('E315')?await matched(folder,'train','train',data.receipt):
    await read(folder+'/train.json');
  await locked(fit.code,fit.revision);
  assert.equal(fit.receipt,receipt);
  assert.equal(fit.model.sha256,record.artifacts[file]);
  return artifact(file,fit.model);
}
const models={cal:await read('data/calibration.json'),e3:await trained('E283-performance-review'),
  e4:await trained('E284-high-ratings'),single:await trained('E315-moves-recognition')};
const {Chess}=await import(pinned('lib/chess.js'));
const out='research/runs/E353/'+stage;
await mkdir(out,{recursive:true});
const save=(name,value)=>writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
await save('receipt',data.receipt);
const membership={},observations={},coverage={},timing={};
const meta={stage,task,revision,code,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage+' '+revision,
  role:'June first games only, fit before calibration evaluation',seed:324,bootstrap:5000,workers:1,
  engine:inv.binding.protocols.nodes19,protocols:hash(json(inv.binding.protocols)),
  receipt,dataset:record.dataset,collection:record.collection,membership,featureMembership:record.membership,
  observations,artifacts,node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model};

function check(g,packed,color,seen,coverage){
  assert.equal(packed.length,g.moves.length);
  const selected=new Set(indices(Chess,g)[color].map(r=>r.ply));
  const b=new Chess(),history=[];
  for(const [j,pair] of packed.entries()){
    const played=g.moves[j];
    if(selected.has(j)){
      const decoded=pair.map(decode);
      verifyLegal(b,decoded,played);
      coverage.decisions++;
      for(const [k,r] of decoded.entries()){
        const token=key(history,k?played:null);
        coverage.queries++;
        if(seen.has(token)){assert.deepEqual(seen.get(token),r);coverage.repeated++;}
        else seen.set(token,r);
      }
    }else{
      skip(b,pair,played);
      coverage.skipped++;
    }
    history.push(played);
  }
}


const people=new Set(),ids=new Set();
async function firstGames(role,model){
  assert(role==='fit'?!model:role==='cal'&&!!model);
  const started=Date.now();
  const raw=await artifact(prior+'/features.json.gz',record.features);
  assert.equal(raw.rows.length*3,manifest.files.fit.games+manifest.files.cal.games);
  assert.deepEqual(raw.names,models.single.tree.names);
  const controls=unpack({...raw,rows:raw.rows.filter(r=>r.role===role)},true);
  const path=ledger+'/'+role+'-nodes19.json.gz';
  assert.equal(inv.files[path].sha256,record.artifacts[path]);
  const games=await artifact(ledger+'/'+role+'.json.gz',manifest.files[role]);
  const entries=await artifact(path,inv.files[path]);
  assert.equal(controls.length,role==='fit'?10445:2317);
  assert.equal(games.length,manifest.files[role].games);
  assert.equal(games.length,entries.length);
  assert.equal(games.length,controls.length*3);
  membership[role]=hash(json(games.map(g=>hash(json(g)))));
  const {picked,strata}=manifest.design[role];
  const counts=Object.fromEntries(Object.keys(picked).map(k=>[k,0]));
  const seen=new Map(),list=[],extra={below:0,lower:0};
  const before=Date.now(),previousIds=ids.size,previousPeople=people.size;
  const stats=coverage[role]={decisions:0,skipped:0,queries:0,repeated:0,parity:0};
  for(const [i,r] of controls.entries()){
    const triple=games.slice(i*3,i*3+3),[g]=triple;
    validate(triple);
    assert(g.role===role&&g.sample===r.sample&&g.sourceMonth==='2026-06');
    if(g.sample==='general'){
      assert.equal(r.weight,strata[g.stratum]/picked[g.stratum]);
      counts[g.stratum]++;
    }else{
      assert(role==='fit'&&r.weight===1&&['below','lower'].includes(g.sample));
      extra[g.sample]++;
    }
    for(const [j,v] of triple.entries()){
      assert.equal(v.weight,r.weight);
      assert.equal(rating(v),r.gameY[j]);
      assert.equal(digest(v),entries[i*3+j][0]);
      ids.add(v.id);
      for(const p of v.players)people.add(p.id);
    }
    const packed=entries[i*3][1],color=side(g);
    check(g,packed,color,seen,stats);
    list.push(rescore(Chess,models,g,color,packed,r,model));
    stats.parity++;
    if(i===35){
      const seconds=(before-start)/1000+(Date.now()-before)*controls.length/36000;
      console.log(role,'projected cumulative seconds',Math.round(seconds));assert(seconds<7200);
    }
    if(list.length%1000===0)console.log(role,'verified first games',list.length);
    assert(Date.now()-start<7200000);
  }
  assert.equal(ids.size-previousIds,games.length);
  assert.equal(people.size-previousPeople,4*controls.length);
  assert.deepEqual(counts,picked);
  assert.deepEqual(extra,role==='fit'?{below:76,lower:369}:{below:0,lower:0});
  assert(Math.abs(list.reduce((s,r)=>s+r.w,0)-(role==='fit'?10111.25:8000))<1e-6);
  assert.equal(stats.decisions,list.reduce((s,r)=>s+r.n,0));
  observations[role]=digest(list.map(r=>digest(r)));
  timing[role]=Date.now()-started;
  return list;
}
async function freeze(){
  const rows=await firstGames('fit'),before=Date.now();
  const model=fit(rows);
  timing.boost=Date.now()-before;
  const [bytes,proof]=pack(model);
  const file=out+'/model.json.gz';
  await writeFile(file,bytes,{flag:'wx'});
  meta.model=proof;
  const saved=JSON.parse(verifyArtifact(await readFile(file),proof,file));
  verify(saved);
  assert.equal(digest(saved),digest(model));
  console.log('Locked model',proof.sha256);
  return saved;
}
const fitted=await freeze();
const evaluated=await firstGames('cal',fitted);
const results={coverage,...report(evaluated)};
const u=results.groups.under2000;
assert.equal(u.players.n,2133);
assert.equal(u.eligible.n,2068);
assert.equal(u.raw.response.direct.down.n,104);
assert.equal(u.shown.response.direct.down.n,25);
assert.equal(digest(fitted),digest(JSON.parse(verifyArtifact(await readFile(out+'/model.json.gz'),meta.model,out+'/model.json.gz'))));
assert.deepEqual(inv.binding.protocols,await configs());
await locked(code,revision);
const raw=json(results);
assert(Buffer.byteLength(raw)+meta.model.bytes<64*2**20);
meta.result=hash(raw);
await save('results',results);
await save('timing',{...timing,stage,durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS});
assert(Date.now()-start<7200000);
await save('run',meta);
console.log(out,meta.result,'seconds',Math.round((Date.now()-start)/1000));
