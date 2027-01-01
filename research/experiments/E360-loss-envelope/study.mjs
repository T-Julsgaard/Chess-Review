import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {key,skip} from '../E314-fresh-800/sparse.mjs';
import {ledger,side,rating,validate} from '../E325-population-histories/panel.mjs';
import {study as prior,matched,unpack} from '../E325-population-histories/inputs.mjs';
import {rescore} from './rescore.mjs';
import {report as original} from '../E348-response-attribution/metrics.mjs';
import {report,projector} from './metrics.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(task==='train'&&['main','replay'].includes(stage)&&process.argv.length===4);
const study='research/experiments/E360-loss-envelope',parent='research/experiments/E348-response-attribution';
const {data,verifyArtifact}=await permission('train');
const receipt=hash(json(data.receipt));
const record=await matched(prior,'features','features',data.receipt);
const code=await fingerprints([...Object.keys(record.code),
  ...['attribute.mjs','metrics.mjs','train.json','train-replay.json','train-results.json'].map(k=>parent+'/'+k),
  ...['plan.md','study.mjs','rescore.mjs','metrics.mjs','metrics.test.mjs','replay.ps1']
    .map(k=>study+'/'+k),
  ...['features.json','features-replay.json','features-results.json','inputs.mjs'].map(k=>prior+'/'+k),
  ...['E341-move-response/metrics','E324-peer-visibility/metrics','E314-fresh-800/sparse',
    'E284-high-ratings/source','E289-beginner-validation/tactics'].map(k=>'research/experiments/'+k+'.mjs')]);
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
async function controls(){
  const raw=await artifact(prior+'/features.json.gz',record.features);
  assert.equal(raw.rows.length*3,manifest.files.fit.games+manifest.files.cal.games);
  assert.deepEqual(raw.names,models.single.tree.names);
  return unpack({...raw,rows:raw.rows.filter(r=>r.role==='cal')},true);
}
const cal=await controls();
const path=ledger+'/cal-nodes19.json.gz';
assert.equal(inv.files[path].sha256,record.artifacts[path]);
const games=await artifact(ledger+'/cal.json.gz',manifest.files.cal);
const entries=await artifact(path,inv.files[path]);
assert.equal(cal.length,2317);
assert.equal(games.length,manifest.files.cal.games);
assert.equal(games.length,entries.length);
assert.equal(games.length,cal.length*3);
const membership=hash(json(games.map(g=>hash(json(g)))));
const out='research/runs/E360/'+task+'-'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(name,value)=>writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
await save('receipt',data.receipt);
const meta={stage,task,revision,code,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage,
  role:'June calibration first games only, no training or selection',seed:324,bootstrap:5000,workers:1,
  engine:'frozen 20000-node SF19 Lite',protocols:hash(json(inv.binding.protocols)),
  receipt,dataset:record.dataset,collection:record.collection,membership,featureMembership:record.membership,
  artifacts,node:process.version,platform:process.platform,cpu:os.cpus()[0].model};

const seen=new Map(),coverage={decisions:0,skipped:0,queries:0,repeated:0,parity:0};
function check(g,packed,color){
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

const {picked,strata}=manifest.design.cal;
const counts=Object.fromEntries(Object.keys(picked).map(k=>[k,0]));
const ids=new Set(),people=new Set(),list=[];
const project=projector(models.single.tree);
const before=Date.now();
for(const [i,r] of cal.entries()){
  const triple=games.slice(i*3,i*3+3),[g]=triple;
  validate(triple);
  assert(g.role==='cal'&&g.sample==='general'&&g.sourceMonth==='2026-06');
  assert.equal(r.weight,strata[g.stratum]/picked[g.stratum]);
  counts[g.stratum]++;
  for(const [j,v] of triple.entries()){
    assert.equal(v.weight,r.weight);
    assert.equal(rating(v),r.gameY[j]);
    assert.equal(digest(v),entries[i*3+j][0]);
    ids.add(v.id);
    for(const p of v.players)people.add(p.id);
  }
  const packed=entries[i*3][1],color=side(g);
  check(g,packed,color);
  list.push(rescore(Chess,models,g,color,packed,r,project));
  coverage.parity++;
  if(i===35){
    const seconds=(before-start)/1000+(Date.now()-before)*cal.length/36000;
    console.log('Projected seconds',Math.round(seconds));assert(seconds<7200);
  }
  if(list.length%500===0)console.log('Verified first games',list.length);
}
assert.equal(ids.size,games.length);
assert.equal(people.size,4*cal.length);
assert.deepEqual(counts,picked);
assert(Math.abs(list.reduce((s,r)=>s+r.w,0)-8000)<1e-6);
assert.equal(coverage.decisions,list.reduce((s,r)=>s+r.n,0));
const comparison=await matched(parent,'train','train',data.receipt);
for(const k of ['receipt','protocols','dataset','collection','membership','featureMembership','artifacts'])
  assert.deepEqual(comparison[k],meta[k],k);
const referenceRows=list.map(r=>r.explain?r:{y:r.y,n:r.n,w:r.w,band:r.band});
assert.equal(hash(json({coverage,...original(referenceRows)})),comparison.result);
meta.control=comparison.result;
const results={coverage,intervals:project.intervals,...report(list)};
assert.equal(revision,head());
await locked(code,revision);
const raw=json(results);
assert(Buffer.byteLength(raw)<64*2**20);
meta.result=hash(raw);meta.durationMs=Date.now()-start;
assert(meta.durationMs<7200000);
await save('results',results);
await save('run',meta);
console.log(out,meta.result,meta.durationMs);
