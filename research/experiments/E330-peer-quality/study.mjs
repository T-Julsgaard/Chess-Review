import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints,head} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {key,skip} from '../E314-fresh-800/sparse.mjs';
import {panel,study as prior,ledger,rating,side} from '../E325-population-histories/panel.mjs';
import {score,qualities} from './quality.mjs';
import {report} from './metrics.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['train','test'].includes(task));
const training=task==='train';
assert(['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
const study = 'research/experiments/E330-peer-quality';
const peers = 'research/experiments/E313-narrow-peers';
const code = await fingerprints([
  ...['plan.md','quality.mjs','quality.test.mjs','study.mjs','metrics.mjs','metrics.test.mjs','replay.ps1'].map(name => study + '/' + name),
  ...['manifest.json','registration-replay.json','scores.json'].map(name => ledger + '/' + name),
  ...['panel.mjs','source.mjs','prior.mjs','rules.md'].map(name=>prior+'/'+name),
  ...training?[]:[study+'/train.json',study+'/train-replay.json',study+'/train-results.json',
    prior+'/train.json',prior+'/train-replay.json',prior+'/train-results.json'],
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
const {data,verifyArtifact,games,manifest,Chess,membership} = await panel(task);
const receipt = hash(json(data.receipt));
const out = 'research/runs/E330/' + task + '-' + stage + '-' + start;
await mkdir(out,{recursive:true});
const save = (name, value) => writeFile(out + '/' + name + '.json',json(value),{flag:'wx'});
await save('receipt',data.receipt);

const inventory = await read(ledger + '/scores.json');
await locked(inventory.binding.code,inventory.session.revision);
assert.equal(inventory.stage,'collection');
assert.equal(inventory.id,digest(inventory.binding));
assert.equal(inventory.binding.dataset,hash(json(manifest)));
assert.equal(inventory.binding.receipt,manifest.receipt);
assert.deepEqual(inventory.binding.protocols,await configs());
const role=training?'fit':'test';
const file=ledger+'/'+role+'-nodes19.json.gz',modelPath=peers+'/models.json.gz';
const fit = await read(peers + '/train.json'), check = await read(peers + '/replay.json');
await locked(fit.code,fit.revision);
for (const k of ['code','inputs','model','receipt','result']) assert.deepEqual(fit[k],check[k],k);
assert.equal(fit.receipt,hash(json({...data.receipt,purpose:'train'})));
const artifact = async (path, entry) => JSON.parse(verifyArtifact(await readFile(path),entry,path));
const models = await artifact(modelPath,fit.model), entries = await artifact(file,inventory.files[file]);
const calibration = await read('data/calibration.json');
const source=games.filter(g=>g.role===role);
assert.equal(entries.length,source.length);
assert.equal(entries.length,manifest.files[role].games);
const artifacts={[file]:inventory.files[file].sha256,[modelPath]:fit.model.sha256};
const seen = new Map(), coverage = {decisions:0,skipped:0,queries:0,repeated:0,parity:0};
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
  return decisions(packed,roots,g.moves,calibration.quality);
}

const meta={stage,task,revision,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage,
  role:training?'June general fit':'August independent peer comparison',seed:324,bootstrap:5000,workers:1,code,
  engine:'frozen nodes19, no new searches',protocols:hash(json(inventory.binding.protocols)),
  receipt,dataset:hash(json(manifest)),collection:inventory.id,membership,artifacts,
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform};
const reference=[],histories=[];
if(!training){
  for(const folder of [prior,study]){
    const run=await matched(folder,'train','train',{...data.receipt,purpose:'train'});
    assert.equal(run.dataset,meta.dataset);
    assert.equal(run.collection,meta.collection);
    assert.notEqual(run.membership,membership);
    const path=folder+'/models.json.gz';
    artifacts[path]=run.model.sha256;
    const saved=await artifact(path,run.model);
    if(folder===study)reference.push(...saved);
    else assert(saved.selection.one&&saved.selection.three);
  }
  assert.equal(reference.length,3*Object.values(manifest.design.fit.strata).reduce((a,b)=>a+b,0));
}
let results;
const before=Date.now();
for(let offset=0;offset<source.length;offset+=3){
  const first=source[offset],y=rating(first),weight=first.weight;
  if(training&&first.sample!=='general'){
    for(let i=offset;i<offset+3;i++)assert.equal(entries[i][0],digest(source[i]));
    continue;
  }
  const triple=[];
  for(let i=offset;i<offset+3;i++){
    const g=source[i];
    assert.equal(g.focal,first.focal);assert.equal(g.weight,weight);
    const moves=checkedMoves(g,i);
    assert.equal(moves.length,g.decisionCounts[side(g)]);
    if(training){
      assert.equal(weight,1);
      const q=qualities(moves);
      assert(q);
      reference.push({rating:rating(g),...q});
    }else{
      const {events,...tactics}=audit(Chess,g.moves,side(g));
      assert.equal(events.length,moves.length);
      const parity=i<12||i%250===0;
      const actual=score(moves,rating(g),models,calibration,reference,parity);
      const fixed=rating(g)===y?actual:score(moves,y,models,calibration,reference,parity);
      if(actual&&parity){assert.equal(actual.account,display(rating(g)));coverage.parity++}
      triple.push({actual,fixed,tactics,result:result(g),n:moves.length});
    }
  }
  if(!training)histories.push({y,weight,games:triple});
  const n=training?reference.length:histories.length*3;
  if(n===36){
    const seconds=(Date.now()-before)*source.length/36000;
    console.log('Projected seconds',Math.round(seconds));assert(seconds<7200);
  }
  if(n%1500===0)console.log('Scored',n);
}
seen.clear();
const used=source.filter(g=>!training||g.sample==='general');
assert.equal(coverage.decisions+coverage.skipped,used.reduce((s,g)=>s+g.moves.length,0));
assert.equal(coverage.decisions,used.reduce((s,g)=>s+g.decisionCounts[side(g)],0));
if(training){
  assert.equal(reference.length,used.length);
  assert.equal(reference.length,3*Object.values(manifest.design.fit.strata).reduce((a,b)=>a+b,0));
  const [bytes,proof]=pack(reference);
  assert(bytes.length<128*2**20);
  await writeFile(out+'/models.json.gz',bytes,{flag:'wx'});
  meta.model=proof;
  results={coverage,sides:reference.length,histories:reference.length/3};
}else{
  results={coverage,...report(histories)};
  assert.equal(histories.length*3,manifest.files.test.games);
}
assert.equal(revision,head());
await locked(code,revision);
assert(Buffer.byteLength(json(results))<128*2**20);
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results',results);
await save('run',meta);
console.log(out,meta.result,meta.durationMs);
