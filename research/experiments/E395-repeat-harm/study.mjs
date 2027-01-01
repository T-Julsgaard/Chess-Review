import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {posix} from 'node:path';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {verifier} from '../E355-peer-transfer/guards.mjs';
import {chronology,each} from '../E384-recent-comparison/comparison.mjs';
import {report} from './metrics.mjs';

import {game,forecast} from '../E315-moves-recognition/model.mjs';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {movesOnlyRating} from '../../../lib/public-scoring.js';
import {command} from './proof.mjs';
const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);assert.equal(os.availableParallelism(),1);
const exp='research/experiments/',study=exp+'E395-repeat-harm',out='research/runs/E395/'+stage;
const e283=exp+'E283-performance-review',e284=exp+'E284-high-ratings',e315=exp+'E315-moves-recognition';
const e316=exp+'E316-rating-spread';
const e355=exp+'E355-peer-transfer',e299=exp+'E299-independent-ranks';
const d18='research/datasets/D018-independent-ranks';
const files=(dir,paths)=>paths.map(k=>dir+'/'+k);
const protocols=await configs(),protocolHash=hash(json(protocols)),artifacts={};

const required=[
  ...files(e355,['test.json','test-replay.json','test-results.json']),
  ...files(e299,['panel.mjs','source.mjs','prior.mjs','test.json','replay.json','results.json']),
  ...files(d18,['test-scores.json','manifest.json','acquisition.json'])];
required.push(e283+'/train.json',e284+'/train.json',...files(e315,['train.json','train-replay.json','train-results.json']),
  ...files(e316,['test.json','test-replay.json','test-results.json']));
const paths=new Set([...required,...files(study,['plan.md','replay.ps1','study.mjs','metrics.mjs','proof.mjs','study.test.mjs']),
  'lib/chess.js','data/calibration.json','package.json','research/data-policy.mjs','research/fresh-format.mjs']);
for(const path of paths) if(/\.[cm]?js$/.test(path)){
  const src=await readFile(path,'utf8');
  for(const [,file] of src.matchAll(/from\s*['"](\.[^'"]+\.[cm]?js)['"]/g))
    paths.add(posix.join(posix.dirname(path),file));
}
const code=await fingerprints([...paths]);
await locked(code,revision);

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
  const receipt=data.receipt,training={...receipt,purpose:'train'};
  const ref=await matched(e316,'test','test',receipt);
  assert.equal(ref.membership,membership);assert.equal(ref.collection,inventory.id);
  async function fitted(folder){
    const r=folder===e315?await matched(folder,'train','train',training):await read(folder+'/train.json');
    assert.equal(r.receipt,hash(json(training)));await locked(r.code,r.revision);
    const path=folder+'/models.json.gz';
    assert.equal(ref.artifacts[path],r.model.sha256);
    return artifact(path,r.model);
  }
  const cal=await read('data/calibration.json'),models={cal,e3:await fitted(e283),e4:await fitted(e284)};
  const direct=await fitted(e315);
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
      const observations=decisions(packed,roots,g.moves,cal.quality);
      const current=movesOnlyRating(observations,cal.movesOnly[name==='nodes18'?'sf18':'sf19'].model);
      if(name==='nodes18')evidence[name].push({sf18:current});
      else {
        const [{moves,rich}]=game(Chess,g.moves,g.timeControl,packed,models,[color]);
        assert.equal(moves.length,observations.length);assert.equal(rich.shipped,current);
        for(const [j,row] of observations.entries())for(const k of Object.keys(row))assert.equal(moves[j][k],row[k]);
        evidence[name].push({sf19:current,direct:forecast(direct,rich).direct});
      }
      if(i===35) {
        const seconds=(Date.now()-before)*games.length/36000;
        console.log(name,'projected seconds',Math.round(seconds));
        assert(seconds<1800);
      }
      if(!((i+1)%1200)) console.log(name,'games',i+1);
    }
    clear();
    assert.equal(session.decisions,games.reduce((s,g)=>s+g.decisionCounts[side(g)],0));
    assert.equal(session.plies,games.reduce((s,g)=>s+g.moves.length,0));
  }
  for(const [path,h] of Object.entries(artifacts)) if(path.startsWith(ledger))assert.equal(anchor.artifacts[path],h);
  assert.deepEqual(coverage,(await read(e355+'/test-results.json')).coverage);
  async function artifact(path,entry) {
    artifacts[path]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  }
  const players=[];
  for(let i=0;i<games.length;i+=3)players.push(games.slice(i,i+3).map((g,j)=>({
    general:g.sample==='general',y:rating(g),...evidence.nodes18[i+j],...evidence.nodes19[i+j]})));
  return {players,coverage,receipt,proof:{membership,dataset:old.dataset,
    collection:inventory.id,anchor:anchor.result,previous:ref.result}};
}
const {players,coverage,receipt,proof}=await transfer();
const bytes=json({coverage,groups:report(players)});
assert(Buffer.byteLength(bytes)<8*2**20);
const record={stage,revision,task:'test',role:'retrospective D018 repeated migration errors',
  command:command(stage,revision),code,workers:1,seed:null,node:process.version,cpu:os.cpus()[0].model,
  platform:process.platform,protocolHash,receipt:hash(json(receipt)),artifacts,...proof,
  projections:digest(players),result:hash(bytes)};
await locked(code,revision);
record.durationMs=Date.now()-start;
assert(record.durationMs<3600000);
await mkdir(out,{recursive:true});
for(const [k,value] of Object.entries({run:json(record),results:bytes,receipt:json(receipt)}))
  await writeFile(out+'/'+k+'.json',value,{flag:'wx'});
console.log(out,record.result,record.durationMs);
