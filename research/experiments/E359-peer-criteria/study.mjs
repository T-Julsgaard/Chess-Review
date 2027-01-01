import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {verifier,disjoint} from '../E355-peer-transfer/guards.mjs';
import {panel,study as prior,ledger,rating,side,targets} from '../E299-independent-ranks/panel.mjs';
import {build} from '../E350-peer-tails/tail.mjs';
import {label,select} from '../E355-peer-transfer/contrasts.mjs';
import {report as reproduce} from '../E355-peer-transfer/metrics.mjs';
import {report,parity} from './metrics.mjs';
import {cross,scores as noPeers} from './pairs.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(os.availableParallelism(),1);
const study='research/experiments/E359-peer-criteria';
const earlier='research/experiments/E355-peer-transfer';
const june='research/experiments/E330-peer-quality';
const peers='research/experiments/E313-narrow-peers';
const tails='research/experiments/E350-peer-tails';
const d25='research/datasets/D025-population-histories';
const files=(dir,paths)=>paths.map(k=>dir+'/'+k);
const code=await fingerprints([
  ...files(study,['plan.md','pairs.mjs','accounting.mjs','metrics.mjs','study.mjs','study.test.mjs','replay.ps1']),
  ...files(earlier,['test.json','test-replay.json','test-results.json']),
  ...files(earlier,['plan.md','contrasts.mjs','guards.mjs','metrics.mjs','study.mjs','study.test.mjs','replay.ps1']),
  ...[june,tails].flatMap(dir=>files(dir,['train.json','train-replay.json','train-results.json'])),
  ...files(prior,['panel.mjs','source.mjs','prior.mjs','test.json','replay.json','results.json']),
  ...files(ledger,['test-scores.json','manifest.json','acquisition.json']),
  ...files(d25,['manifest.json','registration-replay.json','scores.json']),
  june+'/quality.mjs',tails+'/tail.mjs','lib/chess.js','package.json',
  'research/experiments/E324-peer-visibility/metrics.mjs','research/experiments/E322-weighted-histories/inputs.mjs',
  'research/experiments/E291-error-direction/base.mjs',
  peers + '/train.json',peers + '/replay.json','data/calibration.json','lib/public-scoring.js',
  ...['E281-paired-accuracy/panel','E282-rating-models/compact','E282-rating-models/evidence',
    'E284-high-ratings/source','E285-engine-performance/performance','E289-beginner-validation/scores',
    'E289-beginner-validation/tactics','E293-strength-performance/performance',
    'E294-decisive-mistakes/legal','E294-decisive-mistakes/audit','E294-decisive-mistakes/blind',
    'E302-zero-opportunity/metrics','E311-sf19-peers/model','E313-narrow-peers/model',
    'E314-fresh-800/sparse','E314-fresh-800/metrics','E315-moves-recognition/metrics']
    .map(name => 'research/experiments/' + name + '.mjs')
]);
await locked(code,revision);
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('test');
assert.equal(data.receipt.purpose,'test');
const receipt=hash(json(data.receipt));
const trainReceipt={...data.receipt,purpose:'train'};
const frozen=await matched(earlier,'test','test',data.receipt);
assert.equal(frozen.membership,membership);
assert.equal(frozen.workers,1);
for(const [file,value] of Object.entries(frozen.code))assert.equal(code[file],value,file);
const out='research/runs/E359/'+stage;
await mkdir(out,{recursive:true});
const save=(name,value)=>writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
await save('receipt',data.receipt);
const inventory=await read(ledger+'/test-scores.json');
await locked(inventory.binding.code,inventory.session.revision);
assert.equal(inventory.binding.membership,membership);
assert.equal(inventory.stage,'test');
assert.equal(inventory.id,digest(inventory.binding));
assert.equal(hash(json(manifest)),inventory.binding.dataset);
assert.equal(inventory.binding.receipt,manifest.receipt);
assert.deepEqual(inventory.binding.protocols,await configs());
const protocols=hash(json(inventory.binding.protocols));
const old=await read(prior+'/test.json'),replay=await read(prior+'/replay.json');
assert.equal(old.stage,'test');
assert.equal(replay.stage,'replay');
for(const k of ['code','dataset','collection','receipt','artifacts','result']) assert.deepEqual(old[k],replay[k],k);
await locked(old.code,old.revision);
assert.equal(old.receipt,receipt);
assert.equal(old.dataset,inventory.binding.dataset);
assert.equal(old.collection,inventory.id);
assert.equal(old.result,hash(json(await read(prior+'/results.json'))));
assert.equal(manifest.id,'D018');
assert.deepEqual(manifest.quotas,targets);
assert.equal(games.length,5160);
assert.equal(manifest.accounts,6880);
assert(games.every(g=>g.sourceMonth==='2026-07'));
const artifacts={[ledger+'/test.json.gz']:manifest.file.sha256};
async function artifact(path,entry) {
  artifacts[path]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(path),entry,path));
}

// The D025 roster covers all enrolled roles, a superset of the June fit.
const trained=await matched(june,'train','train',trainReceipt);
const proposed=await matched(tails,'train','train',trainReceipt);
const d=await read(d25+'/manifest.json'),repeat=await read(d25+'/registration-replay.json');
const scores=await read(d25+'/scores.json');
assert.equal(d.id,'D025');
assert.equal(d.receipt,manifest.receipt);
assert.equal(d.receipt,scores.binding.receipt);
assert.deepEqual(d.excluded,repeat.excluded);
assert.equal(scores.id,digest(scores.binding));
assert.equal(scores.binding.dataset,hash(json(d)));
assert.deepEqual(scores.binding.protocols,inventory.binding.protocols);
assert.equal(trained.dataset,scores.binding.dataset);
assert.equal(trained.collection,scores.id);
assert.equal(trained.protocols,protocols);
assert.equal(trained.role,'June general fit');
assert.equal(proposed.role,'June general calibration');
assert.notEqual(trained.membership,membership);
for(const k of ['protocols','membership','collection','dataset']) assert.equal(proposed[k],trained[k]);
const inventoryFile=role=>d25+'/'+role+'-nodes19.json.gz';
assert.equal(trained.artifacts[inventoryFile('fit')],scores.files[inventoryFile('fit')].sha256);
assert.equal(proposed.artifacts[inventoryFile('cal')],scores.files[inventoryFile('cal')].sha256);
const reserve=await artifact(d25+'/roster.json.gz',d.excluded);
disjoint(games,reserve,d);
const fit=await read(peers+'/train.json'),check=await read(peers+'/replay.json');
assert.equal(fit.stage,'train');
assert.equal(check.stage,'replay');
await locked(fit.code,fit.revision);
for(const k of ['code','inputs','model','receipt','result']) assert.deepEqual(fit[k],check[k],k);
assert.equal(fit.receipt,hash(json(trainReceipt)));
const modelPath=peers+'/models.json.gz',referencePath=june+'/models.json.gz';
for(const r of [fit,trained,proposed]) assert.equal(r.code['data/calibration.json'],code['data/calibration.json']);
assert.equal(trained.artifacts[modelPath],fit.model.sha256);
assert.equal(proposed.artifacts[modelPath],fit.model.sha256);
assert.equal(proposed.artifacts[referencePath],trained.model.sha256);
assert.equal(proposed.code[tails+'/tail.mjs'],code[tails+'/tail.mjs']);

const coverage={};
async function pass(name,visit) {
  const path=ledger+'/test-'+name+'.json.gz';
  assert.equal(old.artifacts[path],inventory.files[path].sha256);
  const rows=await artifact(path,inventory.files[path]);
  assert.equal(rows.length,games.length);
  const {session,inspect,clear}=verifier(Chess);
  coverage[name]=session;
  const before=Date.now();
  for(const [i,g] of games.entries()) {
    const packed=inspect(g,rows[i]);
    const roots=indices(Chess,g)[side(g)];
    session.decisions+=roots.length;
    visit(g,packed,roots,i);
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

// Freeze every index before opening the competing observations.
const labels=[];
await pass('nodes18',(g,packed,roots)=>{
  const {events,...tactics}=audit(Chess,g.moves,side(g));
  assert.equal(events.length,roots.length);
  const pairs=roots.map(r=>packed[r.ply].map(decode));
  labels.push({...label(pairs),cross:cross(pairs),tactics,result:result(g)});
});
const players=[];
for(let i=0;i<games.length;i+=3) {
  const triple=labels.slice(i,i+3);
  players.push({games:triple,chosen:select(triple),sample:games[i].sample,y:rating(games[i])});
}
const indicesHash=hash(json(players.map(p=>p.chosen)));
assert.equal(indicesHash,frozen.indicesHash);
const labelHash=hash(json(labels));
console.log('SF18 choices locked',indicesHash);
const models=await artifact(modelPath,fit.model),reference=await artifact(referencePath,trained.model);
assert.equal(reference.length,30000);
assert.equal(models.five.peers.length,5700);
assert.equal(models.five.bandwidth,200);
const calibration=await read('data/calibration.json');
const forecast=build({models,reference,calibration});
await pass('nodes19',(g,packed,roots,i)=>{
  const moves=decisions(packed,roots,g.moves,calibration.quality);
  const entry=labels[i],first=players[Math.floor(i/3)].y,actualRating=rating(g);
  assert.equal(moves.length,entry.n);
  const checkParity=i<36||i%250===0;
  const pairs=roots.map(r=>packed[r.ply].map(decode));
  entry.other=label(pairs);
  entry.simple=noPeers(pairs,moves);
  entry.rating=actualRating;
  entry.actual=forecast(moves,actualRating,checkParity);
  entry.fixed=actualRating===first?entry.actual:forecast(moves,first,checkParity);
});
assert.equal(indicesHash,hash(json(players.map(p=>p.chosen))));
assert.deepEqual(artifacts,frozen.artifacts);
assert.equal(frozen.dataset,old.dataset);
assert.equal(frozen.collection,inventory.id);
assert.equal(frozen.protocols,protocols);
const previous={coverage,...reproduce(players)};
assert.equal(previous.groups.general.counts.players,1200);
assert.equal(previous.groups.all.counts.players,1720);
assert.equal(hash(json(previous)),frozen.result);
console.log('E355 reproduced',frozen.result);
const observations=hash(json(players));
const results={coverage,...report(players)};
parity(results.groups,previous.groups);
assert.equal(observations,hash(json(players)));
assert.equal(results.groups.all.roots.incident.total,coverage.nodes18.decisions);
const bytes=json(results);
assert(Buffer.byteLength(bytes)<32*2**20);
await locked(code,revision);
const meta={stage,revision,task:'test',role:'D018 exposed diagnostic of criterion and pair selection',workers:1,code,
  command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision,
  engine:'frozen nodes18 and nodes19, no new searches',seed:324,bootstrap:5000,intervals:'E355 bootstrap only, E359 paired cluster normal',
  dataset:old.dataset,membership,receipt,collection:inventory.id,protocols,artifacts,
  indicesHash,labelHash,observations,replica:frozen.result,source:frozen.revision,node:process.version,cpu:os.cpus()[0].model,platform:process.platform,
  result:hash(bytes),durationMs:Date.now()-start};
await save('results',results);
await save('run',meta);
console.log(out,meta.result,meta.durationMs);
