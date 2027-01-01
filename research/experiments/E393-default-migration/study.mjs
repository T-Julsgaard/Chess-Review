import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {posix} from 'node:path';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {digest,queue} from '../E282-rating-models/evidence.mjs';
import {game,forecast} from '../E315-moves-recognition/model.mjs';
import {soften} from '../E313-narrow-peers/model.mjs';
import {contextualRating,ratingGameQuality,movesOnlyRating} from '../../../lib/public-scoring.js';
import {display} from '../E285-engine-performance/performance.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {score,qualities} from '../E330-peer-quality/quality.mjs';

import {begin} from '../E282-rating-models/sample.mjs';
import {ledger} from '../E282-rating-models/panel.mjs';
import {pair,line} from '../E310-engine-switch/metrics.mjs';
import {report} from './metrics.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);assert.equal(head(),revision);
assert.equal(os.availableParallelism(),1);
const cap=1800;
function budget(){assert(Date.now()-start<cap*1000,'E393 stage time limit reached');}
const exp='research/experiments/',study=exp+'E393-default-migration',out='research/runs/E393/'+stage;
const e310=exp+'E310-engine-switch',d25='research/datasets/D025-population-histories';
const e330=exp+'E330-peer-quality',e313=exp+'E313-narrow-peers',e315=exp+'E315-moves-recognition';
const e283=exp+'E283-performance-review',e284=exp+'E284-high-ratings';
const files=(dir,paths)=>paths.map(k=>dir+'/'+k);
const records=dir=>files(dir,['','-replay','-results'].map(s=>'train'+s+'.json'));
const {base,meta,sample,calibration:cal}=await begin('train');
const {Chess,verifyArtifact,receipt:training}=base,artifacts={};
const paths=new Set([...Object.keys(meta.code),...files(study,['plan.md','study.mjs','metrics.mjs','study.test.mjs','proof.mjs','replay.ps1']),
  ...files(e310,['train.json','replay.json','results.json']),...records(e315),...records(e330),
  e283+'/train.json',e284+'/train.json',...files(e313,['train.json','replay.json']),
  d25+'/manifest.json','analysis.js','lib/chess.js','package.json','research/data-policy.mjs','research/fresh-format.mjs']);
for(const path of paths) if(path.startsWith('research/experiments/')&&/\.[cm]?js$/.test(path)){
  const src=await readFile(path,'utf8');
  for(const [,file] of src.matchAll(/from\s*['"](\.[^'"]+\.[cm]?js)['"]/g))
    paths.add(posix.join(posix.dirname(path),file));
}
const code=await fingerprints([...paths]);
await locked(code,revision);

const prior=await read(e310+'/train.json'),repeat=await read(e310+'/replay.json'),parent=await read(e310+'/results.json');
for(const k of ['code','revision','inputs','receipt','dataset','observations','result'])assert.deepEqual(prior[k],repeat[k],k);
for(const k of ['receipt','dataset','observations'])assert.equal(meta[k],prior[k],k);
assert.equal(hash(json(parent)),prior.result);
assert.equal(prior.result,'7f7b57d63616cbc6e59e1b5141d3b679c9a6ddd56bfdcc67f24e0029ee103cb2');
assert.equal(parent.anchor.sides,676);assert.equal(parent.anchor.sameBand,38);
assert.equal(parent.pooled.under2500.peerBoth.ge300,695);
const book=await read(ledger+'/observations.json');
async function artifact(path,entry){
  artifacts[path]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(path),entry,path));
}
async function fitted(dir,paired=false){
  const r=paired?await matched(dir,'train','train',training):await read(dir+'/train.json');
  assert.equal(r.receipt,hash(json(training)));
  await locked(r.code,r.revision);
  if(dir===e313){
    const repeat=await read(e313+'/replay.json');
    for(const k of ['code','inputs','model','receipt','result'])assert.deepEqual(r[k],repeat[k],k);
  }
  if(dir===e330){
    assert.notEqual(r.dataset,meta.dataset);
    assert.equal(r.dataset,hash(json(await read(d25+'/manifest.json'))));
  }
  return artifact(dir+'/models.json.gz',r.model);
}
const e3=await fitted(e283),e4=await fitted(e284),single=await fitted(e315,true);
const models=await fitted(e313),reference=await fitted(e330,true);
assert.equal(reference.length,30000);

const pool={bandwidth:200,peers:reference.map(r=>({rating:r.rating,weight:1,quality:r.rms}))};
const fixed=[],depth=[];
for(const role of ['train','validation']){
  const a=await sample('sf18',role),b=await sample('sf19',role);
  const games=queue(base.games,'nodes19').filter(g=>g.split===role);
  const path=ledger+'/nodes19-'+role+'.json.gz';
  const entries=await artifact(path,book.files[path]);
  assert.equal(artifacts[path],meta.inputs[path]);
  assert.equal(entries.length,games.length);
  const key=r=>r.id+'/'+r.color;
  const bySide=new Map(pair(a.moves,b.moves).map(p=>[key(p[0]),p]));
  const byDepth=new Map(pair(a.context,b.context).map(p=>[key(p[0]),p]));
  assert.equal(bySide.size,2*games.length);
  for(const [i,g] of games.entries()){
    const [sig,packed]=entries[i];
    assert.equal(sig,digest(g));
    const both=game(Chess,g.moves,g.timeControl,packed,{cal,e3,e4},g.players.map(p=>p.color));
    for(const [j,{moves,rich}] of both.entries()){
      const {color,rating:y}=g.players[j],id=key({id:g.id,color});
      const p=bySide.get(id);
      assert(bySide.delete(id));
      assert.equal(p[1].n,moves.length);assert.equal(p[1].rating,y);
      const directRaw=forecast(single,rich).direct;
      assert.equal(p[1].shipped,rich.shipped);
      assert.equal(p[1].shipped,movesOnlyRating(moves,cal.movesOnly.sf19.model));
      const extra={m18Raw:p[0].shipped,m19Raw:p[1].shipped,directRaw,direct:display(directRaw)};
      fixed.push({...line(p),...extra});
      assert.equal(byDepth.has(id),Boolean(g.depth));
      if(!g.depth)continue;
      const d=line(byDepth.get(id),cal);
      assert(byDepth.delete(id));
      assert.equal(d.m18,display(extra.m18Raw));assert.equal(d.m19,display(extra.m19Raw));
      const peer=contextualRating(y,ratingGameQuality(moves),moves.length,cal.context.sf19.model);
      assert.equal(peer.adjusted,d.p19);
      if(d.p19)assert.equal(display(peer.rating),d.c19);
      const scores=score(moves,y,models,cal,reference,depth.length<36);
      let rms=null;
      if(scores){
        assert(d.p19);assert.equal(scores.shipped,d.c19);
        const rank=contextualRating(y,qualities(moves).rms,moves.length,pool);
        assert(rank.adjusted);rms=display(soften(y,rank.rating));assert.equal(scores.rms,rms);
      }
      depth.push({...d,...extra,rms});
    }
    if(i===35||(i+1)%500===0||i+1===games.length){
      budget();console.log(role,i+1,'of',games.length,'games verified');
    }
  }
  assert.equal(bySide.size+byDepth.size,0);
}
assert.equal(fixed.length,7500);assert.equal(depth.length,2552);
assert.deepEqual(meta.inputs,prior.inputs);
const results=report(depth,fixed,parent),bytes=json(results);
assert(Buffer.byteLength(bytes)<8*2**20);
const record={stage,revision,task:'train',role:'D004 development migration only',
  command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision,
  code,cap,workers:1,seed:null,node:meta.node,cpu:meta.cpu,platform:meta.platform,
  dataset:meta.dataset,observations:meta.observations,receipt:meta.receipt,inputs:meta.inputs,
  artifacts,baseline:prior.result,projections:digest({depth,fixed}),result:hash(bytes)};
await locked(code,revision);assert.equal(head(),revision);budget();
record.durationMs=Date.now()-start;
await mkdir(out,{recursive:true});
for(const [k,value] of Object.entries({run:json(record),results:bytes,receipt:json(training)}))
  await writeFile(out+'/'+k+'.json',value,{flag:'wx'});
console.log(out,record.result,record.durationMs);
