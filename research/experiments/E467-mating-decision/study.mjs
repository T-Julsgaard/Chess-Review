import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {hash,json,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {report} from '../E452-rating-contrasts/ratings.mjs';
import {analyze} from '../E453-early-influence/influence.mjs';
import {segments,quality} from '../E454-paired-loss/fit.mjs';
import {evaluate} from '../E454-paired-loss/compare.mjs';
import {audit} from '../E460-combined-scores/blend.mjs';
import {inspect} from '../E462-pooled-ranks/pooled.mjs';
import {diagnose} from '../E466-tactical-sensitivity/sensitivity.mjs';
import {link} from './link.mjs';
import {evaluateLabels} from './mate.mjs';

const self='research/experiments/E467-mating-decision',root='research/runs/E467';
const paths=['E453-early-influence','E452-rating-contrasts','E330-peer-quality','E454-paired-loss','E460-combined-scores','E462-pooled-ranks','E466-tactical-sensitivity'].map(k=>'research/experiments/'+k);
let phase='admission';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),1);
  const {data,verifyArtifact}=await permission('train');
  const sources=[];
  for(const d of paths)sources.push(await matched(d,'train','train',data.receipt));
  const [parent,anchor,trained,prior,paired,combined,sensitive]=sources;
  assert.equal(sensitive.original,combined.result);
  assert.equal(combined.original,paired.result);
  assert.equal(paired.original,prior.result);
  assert.equal(prior.original,parent.result);
  assert.equal(parent.original,anchor.result);
  for(const r of [anchor,trained]){
    for(const k of ['dataset','membership','collection','protocols'])assert.equal(r[k],parent[k]);
  }
  assert.equal(trained.role,'June general fit');
  const records=await fingerprints(paths.flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...sensitive.code,...await fingerprints([
      'research/experiments/E289-beginner-validation/tactics.mjs',
      'research/experiments/E294-decisive-mistakes/audit.mjs',
      'research/experiments/E294-decisive-mistakes/legal.mjs',
      'research/experiments/E325-population-histories/panel.mjs',
      'research/datasets/D025-population-histories/manifest.json'
    ]),...await fingerprints(
    ['study.mjs','plan.md','replay.ps1','mate.mjs','link.mjs','study.test.mjs'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  phase='verify caches';
  const a=await readFile(root+'/held/main.json.gz'),b=await readFile(root+'/held/replay.json.gz');
  assert(a.equals(b)&&a.length===parent.cache.bytes);
  const {rows,referenceInputs,folds}=JSON.parse(verifyArtifact(a,parent.cache,'E453/observations.json.gz'));
  const modelPath=paths[2]+'/models.json.gz';
  assert.equal(parent.artifacts[modelPath],trained.model.sha256);
  const reference=JSON.parse(verifyArtifact(await readFile(modelPath),trained.model,modelPath));
  assert.equal(rows.length,9795);
  assert.equal(folds.length,30000);assert.equal(referenceInputs.length,30000);assert.equal(reference.length,30000);
  const make=inputs=>{
    const moves=inputs.map(([bestExpected,quality])=>({eligible:true,bestExpected,quality}));
    const q=qualities(moves),x=segments(inputs);
    assert(Math.abs(quality(x)-q.rms)<1e-8);
    return {q,x};
  };
  const lookup=new Map();
  for(const [i,r] of reference.entries()){
    const {q,x}=make(referenceInputs[i]);
    assert.deepEqual({rating:r.rating,...q},r);
    assert(Number.isInteger(folds[i])&&folds[i]>=0&&folds[i]<5);
    r.segments=x;
    if(i%3===0&&r.rating<1800){
      lookup.set(i/3,folds[i]);
    }
  }
  for(const p of rows){
    const sel=pairIndices(p.games);
    assert.deepEqual(sel.all??null,p.ids);assert.equal(!!sel.exceptional,p.exceptional);
    p.pair=p.ids?.map(j=>p.games[j])??null;
    for(const g of p.games){
      const {q,x}=make(g.quality);
      assert.equal(q.rms,g.squares);assert.equal(g.n,g.quality.length);
      g.segments=x;
    }
  }
  const general=rows.filter(p=>p.sample==='general');assert.equal(general.length,lookup.size);
  let pos=0;
  for(const [i,f] of lookup){
    const p=general[pos++];assert.equal(f,p.pool);
    for(const [j,g] of p.games.entries()){
      assert.equal(g.y,reference[i*3+j].rating);assert.deepEqual(g.quality,referenceInputs[i*3+j]);
    }
  }
  assert.equal(hash(json(analyze(rows))),parent.result);
  const previous=JSON.parse(await readFile(paths[1]+'/train-results.json'));
  assert.equal(hash(json({total:rows.length,checks:previous.checks,...report(rows)})),anchor.result);
  phase='fit and compare';
  const replay=evaluate(rows,reference,folds);
  assert.equal(hash(json(replay)),prior.result);
  phase='shared analysis';
  const profiles=audit(rows,reference,folds,replay.models);
  assert.equal(hash(json(profiles)),paired.result);
  phase='pool ranks';
  const pooled=inspect(rows,reference,folds,replay.models,profiles);
  assert.equal(hash(json(pooled)),combined.result);
  phase='tactical benchmark sensitivity';
  const past=diagnose(rows,profiles,pooled);
  assert.equal(hash(json(past)),sensitive.result);
  phase='verify mating histories';
  const {edits,counts}=await link(rows,parent,data,verifyArtifact);
  phase='compare original and changed choices';
  const output={counts,...evaluateLabels(rows,edits,past)};
  const flags=Buffer.from(edits),mask={bytes:flags.length,sha256:hash(flags)};
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<1800000);
  const record={stage,revision,task:'train',role:'June mating move audit',original:sensitive.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,mask,receipt:hash(json(data.receipt)),cache:parent.cache,artifacts:parent.artifacts,
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    protocols:parent.protocols,engine:'saved SF19 observations only',seed:467,bootstrap:5000,result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  await writeFile(out+'/edits.bin',flags,{flag:'wx'});
  console.log(out,record.result,durationMs);
}
run().catch(error=>{
  console.error('E467 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
