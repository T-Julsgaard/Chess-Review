import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {committed,decode} from '../E282-rating-models/compact.mjs';
import {evidence} from '../E282-rating-models/features.mjs';
import {inputs,predict} from '../E283-performance-review/candidate.mjs';
import {study as prior,ledger,pinned} from '../E284-high-ratings/source.mjs';
import {openPanel} from '../E284-high-ratings/panel.mjs';
import {apply} from '../E284-high-ratings/candidate.mjs';
import {position} from '../E284-high-ratings/style.mjs';
import {calibratedReview} from '../../../lib/calibrated-review.js';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {study,names,cases,verifyLine} from './lines.mjs';
import {card,describe,intervention,route} from './performance.mjs';
import {humanMetrics,fixtureMetrics,decision,headers} from './metrics.mjs';

const stage=process.argv[2],start=Date.now(),revision=head(),e3='research/experiments/E283-performance-review';
assert(['evaluate','replay'].includes(stage));
const code=await fingerprints(['study.mjs','metrics.mjs','performance.mjs','observations.json','lines.mjs','plan.md']
  .map(f=>study+'/'+f).concat([prior+'/train.json',e3+'/train.json',ledger+'/scores.json','lib/calibrated-review.js',
    'lib/variant.js','lib/chess.js']));
committed(code,revision);
const synthetic=await read(study+'/observations.json'),protocols=await configs();
const six=await read(ledger+'/scores.json'),prev=await read(e3+'/train.json'),fit=await read(prior+'/train.json');
for(const [files,ref] of [[synthetic.binding.code,synthetic.session.revision],[fit.code,fit.revision],
  [prev.code,prev.revision],[six.binding.code,six.session.revision]]){
  committed(files,ref);assert.deepEqual(files,await fingerprints(Object.keys(files)));
}
for(const inv of [synthetic,six]){
  assert.equal(inv.id,digest(inv.binding));assert.deepEqual(inv.binding.protocols,protocols);
}
assert.equal(synthetic.binding.parents.at(-1),hash(json(six)));
const {roster,manifest,data,verifyArtifact}=await openPanel('train',['test']);
assert.equal(hash(json(manifest)),six.binding.dataset);
assert.equal(six.binding.dataset,fit.dataset);
assert.equal(synthetic.binding.receipt,manifest.admission);
assert.equal(hash(json(data.receipt)),fit.receipt);assert.equal(prev.receipt,fit.receipt);
const {Chess}=await import(pinned('lib/chess.js'));
const calibration=await read('data/calibration.json'),artifacts={};
async function artifact(file,entry){
  artifacts[file]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),entry,file));
}
const lines=await artifact(study+'/lines.json.gz',synthetic.artifact);
const e283=await artifact(e3+'/models.json.gz',prev.model),e284=await artifact(prior+'/models.json.gz',fit.model);
const groups=new Map();
for(const line of lines){
  const {id,n,source,i}=line.signature;
  assert.equal(id,synthetic.id);
  assert(names.includes(n)&&names.includes(source)&&cases[i]);
  verifyLine(Chess,line,i,n===source);
  const k=[n,source,i].join('/');
  assert(!groups.has(k));groups.set(k,line);
  for(const row of line.rows.flat())if(row.rawInfo)validateSearch(row);
}
assert.equal(groups.size,96);

// Compare the simulated headers with real extension routing. Never use a
// fixed-node SF18 result to stand in for a depth-16 contextual score.
function runtime(moves,rows,engine,color,routed){
  const board=new Chess(),positions=[{fen:board.fen()}],bests=[];
  for(const [j,u] of moves.entries()){
    const pair=rows[j],best=pair[0],played=pair.at(-1);
    const step={color:board.turn(),from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]};
    board.move(step);positions.push({...step,fen:board.fen()});
    bests.push({bestmove:best.bestmove,score:best.score,playedScore:played.score,
      calibration:{version:calibration.version,build:engine==='sf19'?'sf19lite':'nnue',
        nodes:20000,contextVersion:calibration.context.sf19.candidateVersion},
      ratingEvidence:{candidateVersion:calibration.movesOnly[engine].candidateVersion,bestmove:best.bestmove,
        best:best.score,played:played.score}});
  }
  for(const rating of headers){
    const r=routed[rating],players={[color]:{rating}};
    const plain=calibratedReview(positions,bests,calibration,players,'moves')[color];
    assert.equal(plain.rating,r.moves);
    if(engine==='sf19'){
      const actual=calibratedReview(positions,bests,calibration,players,'context')[color];
      assert.equal(actual.rating,r.value);assert.equal(actual.ratingMethod,r.method);
    }
  }
}
const results={};
for(const n of names){
  const engine=n==='nodes19'?'sf19':'sf18',human=[];
  const file=ledger+'/'+n+'.json.gz';
  const compact=await artifact(file,six.files[file]);
  assert.equal(compact.length,roster.test.length);
  for(const [i,g] of roster.test.entries()){
    assert.equal(compact[i][0],digest(g));
    const pairs=compact[i][1].map(line=>line.map(decode));
    const sides=evidence(Chess,g.moves,g.clock,g.timeControl,pairs,calibration.quality);
    for(const {rating,color} of g.players){
      const rows=sides[color],x=card(rows,pairs,calibration.quality.outcome);
      assert.equal(x.result.n,g.decisionCounts[color]);
      human.push({card:x.result,stratum:g.stratum,rating,id:g.id,...intervention(rows,x.decisions,engine,rating,calibration)});
    }
  }
  const metrics={human:humanMetrics(human)};
  for(const source of names){
    const sample=cases.map(({color},i)=>{
      const {moves,rows:pairs}=groups.get([n,source,i].join('/'));
      assert.deepEqual(moves,groups.get([source,source,i].join('/')).moves);
      const tc='180+0',decisions=evidence(Chess,moves,null,tc,pairs,calibration.quality)[color];
      const x=card(decisions,pairs,calibration.quality.outcome);
      describe(x.result);
      const routed=Object.fromEntries(headers.map(rating=>[rating,route(decisions,engine,rating,calibration)]));
      runtime(moves,pairs,engine,color,routed);
      let estimate=null;
      if(decisions.length>=10){
        const baseline=predict(e283[engine],inputs(decisions,pairs,tc,null));
        estimate=apply(e284,position(Chess,moves,tc,null)[color],baseline).candidate;
      }
      return {card:x.result,moves:routed[1500].moves,routed,e284:estimate,history:digest(moves)};
    });
    metrics[n===source?'self':'cross']=fixtureMetrics(sample);
  }
  metrics.failures=decision(metrics.self,metrics.cross,metrics.human.ordinary);
  results[engine]=metrics;
  console.log(engine,'verified');
}
const out='research/runs/E285/'+stage+'-'+start;
await mkdir(out,{recursive:true});
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,seed:285,command:'node '+study+'/study.mjs '+stage,
  dataset:hash(json(manifest)),collection:hash(json(synthetic)),receipt:hash(json(data.receipt)),
  cpu:os.cpus()[0].model,platform:process.platform,node:process.version,result:hash(json(results)),
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
