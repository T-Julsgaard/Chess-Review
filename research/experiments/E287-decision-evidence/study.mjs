import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed,decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {evidence} from '../E282-rating-models/features.mjs';
import {inputs,predict} from '../E283-performance-review/candidate.mjs';
import {study as prior} from '../E284-high-ratings/source.mjs';
import {apply} from '../E284-high-ratings/candidate.mjs';
import {position} from '../E284-high-ratings/style.mjs';
import {movesOnlyRating} from '../../../lib/public-scoring.js';
import {study,ledger,panel} from './panel.mjs';
import {measure,compare,evaluate} from './measure.mjs';

const stage=process.argv[2],start=Date.now(),revision=head(),e3='research/experiments/E283-performance-review';
assert(['test','replay'].includes(stage));
const code=await fingerprints(['study.mjs','measure.mjs','panel.mjs','plan.md'].map(f=>study+'/'+f)
  .concat([prior+'/train.json',e3+'/train.json',ledger+'/scores.json',ledger+'/manifest.json',
    'research/experiments/E285-engine-performance/performance.mjs']));
committed(code,revision);
const inv=await read(ledger+'/scores.json'),prev=await read(e3+'/train.json'),fit=await read(prior+'/train.json');
for(const [files,ref] of [[inv.binding.code,inv.session.revision],[fit.code,fit.revision],[prev.code,prev.revision]]){
  committed(files,ref);assert.deepEqual(files,await fingerprints(Object.keys(files)));
}
assert.equal(inv.id,digest(inv.binding));assert.deepEqual(inv.binding.protocols,await configs());
const {games,manifest,data,verifyArtifact,Chess}=await panel('test');
assert.equal(hash(json(manifest)),inv.binding.dataset);
assert.equal(inv.binding.receipt,manifest.admission);
assert.equal(hash(json({...data.receipt,purpose:'train'})),fit.receipt);assert.equal(prev.receipt,fit.receipt);
const calibration=await read('data/calibration.json'),artifacts={};
async function artifact(file,entry){
  artifacts[file]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),entry,file));
}
const e283=await artifact(e3+'/models.json.gz',prev.model),e284=await artifact(prior+'/models.json.gz',fit.model);
const scores={};
for(const name of ['nodes19','nodes18']){
  const file=ledger+'/'+name+'.json.gz';
  scores[name]=await artifact(file,inv.files[file]);
  assert.equal(scores[name].length,games.length);
}
const rows=[];
for(const [i,g] of games.entries()){
  const byColor={w:{},b:{}},styles=position(Chess,g.moves,g.timeControl,g.clock);
  for(const [engine,n] of [['sf19','nodes19'],['sf18','nodes18']]){
    const [key,packed]=scores[n][i];
    assert.equal(key,digest(g));
    const pairs=packed.map(pair=>pair.map(decode)),board=new Chess();
    for(const [j,pair] of pairs.entries())verifyLegal(board,pair,g.moves[j]);
    const sides=evidence(Chess,g.moves,g.clock,g.timeControl,pairs,calibration.quality);
    for(const color of ['w','b']){
      const moves=sides[color],x=inputs(moves,pairs,g.timeControl,g.clock);
      assert.equal(x.n,g.decisionCounts[color]);
      const full=apply(e284,styles[color],predict(e283[engine],x));
      const plain=apply(e284,{...styles[color],clock:null,complete:false},
        predict(e283[engine],{...x,clock:null,complete:false}));
      assert(!plain.used&&Math.abs(full.candidate-plain.candidate)<=100+1e-8);
      byColor[color][engine]={...measure(moves,pairs,calibration.quality.outcome),
        shipped:movesOnlyRating(moves,calibration.movesOnly[engine].model),
        e284:full.candidate,masked:plain.candidate};
    }
  }
  for(const {color,rating} of g.players){
    const {sf19,sf18}=byColor[color];
    rows.push({id:i,rating,stratum:g.stratum,n:g.decisionCounts[color],sf19,sf18,...compare(sf19,sf18)});
  }
}
assert.equal(rows.length,manifest.accounts);
const results=evaluate(rows),out='research/runs/E287/'+stage+'-'+start;
await mkdir(out,{recursive:true});
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,seed:287,command:'node '+study+'/study.mjs '+stage,
  dataset:hash(json(manifest)),collection:hash(json(inv)),receipt:hash(json(data.receipt)),
  cpu:os.cpus()[0].model,platform:process.platform,node:process.version,result:hash(json(results)),
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
