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
import {replaySynthetic} from './synthetic.mjs';
import {evaluateResponses} from './response.mjs';

const self='research/experiments/E458-perfect-response',root='research/runs/E458';
const paths=['E453-early-influence','E452-rating-contrasts','E330-peer-quality','E454-paired-loss'].map(k=>'research/experiments/'+k);
let phase='admission';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),1);
  const {data,verifyArtifact}=await permission('train');
  const sources=[];
  for(const d of paths)sources.push(await matched(d,'train','train',data.receipt));
  const [parent,anchor,trained,prior]=sources;
  assert.equal(prior.original,parent.result);
  assert.equal(parent.original,anchor.result);
  for(const r of [anchor,trained]){
    for(const k of ['dataset','membership','collection','protocols'])assert.equal(r[k],parent[k]);
  }
  assert.equal(trained.role,'June general fit');
  const synthetic=await replaySynthetic(data.receipt,revision);
  const records=await fingerprints(paths.flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')).concat(synthetic.files));
  const code={...prior.code,...synthetic.context.binding.code,...await fingerprints(
    ['study.mjs','plan.md','replay.ps1','synthetic.mjs','response.mjs','study.test.mjs'].map(k=>self+'/'+k))};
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
  phase='perfect and one-change performance';
  const output=evaluateResponses(synthetic,reference,replay.models[5].b);
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<1800000);
  const record={stage,revision,task:'train',role:'E391 synthetic account and loss response',original:prior.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt:hash(json(data.receipt)),cache:parent.cache,synthetic:synthetic.bound,artifacts:{...parent.artifacts,...synthetic.artifacts},
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    protocols:parent.protocols,engine:'E391 verified paired engine observations and June SF19',seed:458,bootstrap:5000,result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  console.log(out,record.result,durationMs);
}
run().catch(error=>{
  console.error('E458 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
