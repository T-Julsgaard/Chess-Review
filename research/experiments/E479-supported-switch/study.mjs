import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {report as outcomes} from '../E473-mate-consequences/outcomes.mjs';
import {report as mates} from '../E474-alternative-mates/analysis.mjs';
import {evaluate as replay} from '../E475-king-safety/safety.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {join,evaluate as consensus} from '../E476-single-game-consensus/consensus.mjs';
import {enrich,evaluate as eligibility} from '../E477-high-eligibility/eligibility.mjs';
import {evaluate as halves} from '../E478-sustained-play/halves.mjs';
import {evaluate} from './switch.mjs';

const self='research/experiments/E479-supported-switch',root='research/runs/E479';
const paths=["research/experiments/E453-early-influence","research/experiments/E467-mating-decision","research/experiments/E472-additional-highs","research/experiments/E473-mate-consequences","research/experiments/E474-alternative-mates","research/experiments/E475-king-safety","research/experiments/E441-severe-recovery","research/experiments/E443-peer-crossfit","research/experiments/E476-single-game-consensus","research/experiments/E477-high-eligibility","research/experiments/E330-peer-quality","research/experiments/E478-sustained-play"];
let phase='verification';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),1);
  const {data,verifyArtifact}=await permission('train');
  const sources=[];
  for(const d of paths)sources.push(await matched(d,'train','train',data.receipt));
  const [scores,legal,flags,prior,parent,safety,cal,fit,previous,ceiling,trained,priorSplit]=sources;
  assert.equal(priorSplit.original,ceiling.result);
  assert.equal(priorSplit.membership,ceiling.membership);
  assert.deepEqual(priorSplit.reference,trained.model);
  assert.equal(ceiling.original,previous.result);
  assert.equal(ceiling.membership,previous.membership);
  assert.equal(trained.role,'June general fit');
  const modelPath=paths[10]+'/models.json.gz';
  assert.equal(scores.artifacts[modelPath],trained.model.sha256);
  assert.equal(previous.original,safety.result);
  assert.equal(previous.membership,safety.membership);
  assert.equal(safety.original,parent.result);
  assert.deepEqual(scores.cal,cal.cache);assert.deepEqual(scores.fit,fit.cache);
  assert.equal(parent.original,prior.result);
  assert.equal(prior.original,flags.result);
  assert.deepEqual(parent.source,prior.evidence);assert.deepEqual(legal.mask,prior.mask);
  assert.deepEqual(scores.cache,prior.cache);
  for(const src of sources)for(const k of ['dataset','collection','protocols'])assert.equal(src[k],parent[k]);
  for(const src of sources.slice(0,6))assert.equal(src.membership,parent.membership);
  const records=await fingerprints(paths.flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...priorSplit.code,...await fingerprints(
    ['study.mjs','plan.md','replay.ps1','switch.mjs','study.test.mjs','AMENDMENT.md'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  async function get(name,entry){
    const base=root+'/held/'+name+'-';
    const a=await readFile(base+'main.json.gz'),b=await readFile(base+'replay.json.gz');
    assert(a.equals(b)&&a.length===entry.bytes);
    return JSON.parse(verifyArtifact(a,entry,name+'.json.gz'));
  }
  phase='verify paired inputs';
  const games=await get('games',prior.evidence),proofs=await get('proofs',parent.evidence);
  const {rows,folds,referenceInputs}=await get('scores',scores.cache);
  assert.equal(rows.length,9795);
  assert.equal(hash(json(outcomes(games,await read(paths[2]+'/train-results.json')))),prior.result);
  assert.equal(hash(json(mates(games,proofs))),parent.result);
  phase='replay king safety';
  assert.equal(hash(json(replay(rows,games,proofs,await read(paths[1]+'/train-results.json')))),safety.result);
  let index=0;
  for(const [role,ref] of [['fit',fit],['cal',cal]]){
    phase='verify '+role;
    const {players,details,profiles}=await get(role,ref.cache);
    assert.equal(digest(players),ref.observations);
    const next=join(rows,index,role,players,details);
    assert.equal(enrich(rows,index,players,details,profiles),next);
    index=next;
  }
  assert.equal(index,rows.length);
  phase='evaluate single game signals';
  const check=consensus(rows,games,proofs,referenceInputs,folds);
  assert.equal(hash(json(check)),previous.result);
  phase='measure eligibility ceilings';
  const baseline=eligibility(rows,games,proofs,check);
  assert.equal(hash(json(baseline)),ceiling.result);
  phase='verify reference and compare halves';
  const ref=JSON.parse(verifyArtifact(await readFile(modelPath),trained.model,modelPath));
  const results=halves(rows,games,proofs,baseline,referenceInputs,folds,ref);
  assert.equal(hash(json(results)),priorSplit.result);
  phase='evaluate supported switches';
  const output=evaluate(rows,games,proofs,results,referenceInputs,folds,ref);
  // Reconstruct the rejected report by masking only the affected counts.
  const rejected=structuredClone(output);
  for(const cell of Object.values(rejected.cells))for(const method of Object.values(cell.methods))
    for(const scope of Object.values(method))for(const part of Object.values(scope.parts))
      for(const rule of ['baseline','chrono','balanced']){
        part[rule].cleaner=0;part[rule].worse=0;
      }
  assert.equal(hash(json(rejected)),'552dde28ae4dd786bcf0a7763c7c8c3976e22d4cd5e1c89d0cdf514c5d939657');
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<1800000);
  const record={stage,revision,task:'train',role:'June supported switch',original:priorSplit.result,reference:trained.model,fit:fit.cache,cal:cal.cache,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt:hash(json(data.receipt)),scores:scores.cache,games:prior.evidence,proofs:parent.evidence,
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    protocols:parent.protocols,engine:'saved SF19 observations only',seed:479,bootstrap:5000,
    result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  console.log(out,record.result,durationMs);
}
run().catch(error=>{
  console.error('E479 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
