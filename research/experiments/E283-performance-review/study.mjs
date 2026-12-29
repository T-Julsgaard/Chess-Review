import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {cohort,ledger as earlier,study as prior} from '../E282-rating-models/panel.mjs';
import {configs,digest,queue} from '../E282-rating-models/evidence.mjs';
import {decode,committed} from '../E282-rating-models/compact.mjs';
import {features,evidence} from '../E282-rating-models/features.mjs';
import {estimate} from '../E282-rating-models/moves.mjs';
import {movesOnlyRating} from '../../../lib/public-scoring.js';
import {choose,inputs} from './candidate.mjs';
import {evaluate} from './audit.mjs';
import {fresh,study,ledger} from './fresh.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['train','test','replay'].includes(stage));
const code=await fingerprints(['study.mjs','candidate.mjs','audit.mjs','plan.md','fresh.mjs','performance.js']
  .map(f=>study+'/'+f).concat([earlier+'/observations.json',prior+'/train.json',ledger+'/manifest.json',
    prior+'/features.mjs',prior+'/moves.mjs',prior+'/metrics.mjs','lib/public-scoring.js',
    'tools/calibration/fit-rating.mjs','tools/calibration/fit-huber.mjs','data/calibration.json']));
committed(code,revision);
const out='research/runs/E283/'+stage+'-'+start;
await mkdir(out,{recursive:true});
const panel=stage==='train'?null:await fresh('test');
const base=panel?.base??await cohort('train');
await writeFile(out+'/receipt.json',json(base.receipt),{flag:'wx'});
const d4=await read(earlier+'/observations.json'),protocols=await configs();
assert.deepEqual(d4.protocols,protocols);
assert.equal(d4.dataset,hash(json(base.d004)));
assert.equal(d4.admission,hash(json({...base.receipt,purpose:'collect'})));
const train=await read(prior+'/train.json');
assert.equal(train.observations,hash(json(d4)));
assert.equal(train.receipt,hash(json({...base.receipt,purpose:'train'})));
committed(train.code,train.revision);
assert.deepEqual(train.code,await fingerprints(Object.keys(train.code)));
const calibration=await read('data/calibration.json');
const meta={stage,revision,code,command:'node '+study+'/study.mjs '+stage,seed:283,protocols,
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform,receipt:hash(json(base.receipt)),inputs:{}};
async function artifact(file,entry){
  meta.inputs[file]=entry.sha256;
  return JSON.parse(base.verifyArtifact(await readFile(file),entry,file));
}
const old=await artifact(prior+'/models.json.gz',train.model);
let d5,freeze,locked,dev;
if(panel){
  const files=[study+'/train.json',study+'/development.json',ledger+'/scores.json'];
  committed(await fingerprints(files),revision);
  d5=await read(files[2]);
  assert.equal(d5.id,digest(d5.binding));
  assert.equal(d5.binding.dataset,hash(json(panel.manifest)));
  assert.equal(d5.binding.receipt,d4.admission);
  assert.equal(d5.binding.prior,train.observations);
  assert.deepEqual(d5.binding.protocols,protocols);
  committed(d5.binding.code,d5.session.revision);
  meta.scores=hash(json(d5));
  freeze=await read(files[0]);
  assert.deepEqual(freeze.code,code);
  assert.equal(freeze.receipt,train.receipt);
  dev=await read(files[1]);
  assert.equal(hash(json(dev)),freeze.result);
  locked=await artifact(study+'/models.json.gz',freeze.model);
  meta.freeze=hash(json(freeze));
}
async function load(engine,role){
  const name=engine==='sf19'?'nodes19':'nodes18',test=role==='test';
  assert(test?panel:stage!=='test');
  const games=test?panel.games:queue(base.games,name).filter(g=>g.split===role);
  const file=test?ledger+'/'+name+'.json.gz':earlier+'/'+name+'-'+role+'.json.gz';
  const raw=await artifact(file,(test?d5:d4).files[file]);
  assert.equal(raw.length,games.length);
  const rows=[];
  for(const [i,g] of games.entries()){
    const [key,packed]=raw[i];
    assert.equal(key,digest(g));
    const pairs=packed.map(pair=>pair.map(decode));
    const sides=evidence(base.Chess,g.moves,g.clock,g.timeControl,pairs,calibration.quality);
    for(const {color,rating} of g.players){
      const moves=sides[color],x=features(moves,g.timeControl),row=inputs(moves,pairs,g.timeControl,g.clock);
      assert.equal(row.n,g.decisionCounts[color]);
      rows.push({...row,id:g.id,stratum:g.stratum,split:role,rating,ratingTarget:rating,
        contested:moves.filter(r=>r.bestExpected>.05&&r.bestExpected<.95).length,
        shipped:movesOnlyRating(moves,calibration.movesOnly[engine].model),
        refit:estimate(old[engine].refit,x),previous:estimate(old[engine].best,x),
        previousPlain:estimate(old[engine].noClock,x)});
    }
  }
  return rows;
}
const results={},models={};
for(const e of ['sf19','sf18']){
  if(stage!=='test'){
    const training=await load(e,'train'),validation=await load(e,'validation');
    const {selected,grid}=choose(training,validation);
    const comparison={grid,weighted:selected.weighted,...evaluate(validation,selected)};
    if(stage==='replay'){
      assert.equal(digest(comparison),digest(dev[e]));
      assert.equal(digest(selected),digest(locked[e]));
    }else{
      results[e]=comparison;models[e]=selected;
    }
  }
  if(stage!=='train'){
    const current=await load(e,'test');
    models[e]=locked[e];results[e]=evaluate(current,locked[e],dev[e]);
  }
  console.log(e,'checked');
}
const result=json(results),model=Buffer.from(JSON.stringify(models)),gz=gzipSync(model);
Object.assign(meta,{durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,result:hash(result),
  model:{bytes:gz.length,sha256:hash(gz),uncompressedSha256:hash(model)}});
for(const [file,x] of Object.entries({'results.json':result,'run.json':json(meta),'models.json.gz':gz}))
  await writeFile(out+'/'+file,x,{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
