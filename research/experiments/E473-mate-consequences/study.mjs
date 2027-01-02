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
import {evaluate as replay,references} from '../E471-prior-performance/history.mjs';
import {evaluate} from '../E472-additional-highs/highs.mjs';
import {gzipSync} from 'node:zlib';
import {collect} from './panel.mjs';
import {report as summarize} from './outcomes.mjs';

const self='research/experiments/E473-mate-consequences',root='research/runs/E473';
const paths=['E453-early-influence','E452-rating-contrasts','E330-peer-quality','E454-paired-loss','E460-combined-scores','E462-pooled-ranks','E466-tactical-sensitivity','E467-mating-decision'].map(k=>'research/experiments/'+k);
let phase='admission';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),1);
  const {data,verifyArtifact}=await permission('train');
  const sources=[];
  for(const d of paths)sources.push(await matched(d,'train','train',data.receipt));
  const [parent,anchor,trained,prior,paired,combined,sensitive,legal]=sources;
  assert.equal(legal.original,sensitive.result);
  assert.equal(sensitive.original,combined.result);
  assert.equal(combined.original,paired.result);
  assert.equal(paired.original,prior.result);
  assert.equal(prior.original,parent.result);
  assert.equal(parent.original,anchor.result);
  for(const r of [anchor,trained]){
    for(const k of ['dataset','membership','collection','protocols'])assert.equal(r[k],parent[k]);
  }
  assert.equal(trained.role,'June general fit');
  const folder='research/experiments/E325-population-histories';
  const features=await matched(folder,'features','features',data.receipt);
  for(const k of ['dataset','membership','collection'])assert.equal(features[k],parent[k]);
  const source='research/experiments/E471-prior-performance';
  const base=await matched(source,'train','train',data.receipt);
  assert.equal(base.original,legal.result);
  const source2='research/experiments/E472-additional-highs';
  const base2=await matched(source2,'train','train',data.receipt);
  assert.equal(base2.original,base.result);
  const records=await fingerprints([...['','-replay','-results'].map(s=>source2+'/train'+s+'.json'),...['','-replay','-results'].map(s=>source+'/train'+s+'.json'),...paths.flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')),
    ...['','-replay','-results'].map(s=>folder+'/features'+s+'.json')]);
  const code={...base2.code,...await fingerprints(
    ['study.mjs','plan.md','panel.mjs','replay.ps1','mate.mjs','outcomes.mjs','study.test.mjs'].map(k=>self+'/'+k))};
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
  phase='verify legal edits';
  const edits=await readFile(root+'/held/main.bin');
  assert(edits.equals(await readFile(root+'/held/replay.bin')));
  assert.equal(hash(edits),legal.mask.sha256);
  assert.equal(edits.length,legal.mask.bytes);assert.equal(edits.length,rows.length*3);
  const baseline=JSON.parse(await readFile(paths.at(-1)+'/train-results.json'));
  assert.equal(hash(json(baseline)),legal.result);
  assert.equal(baseline.counts.changed,edits.reduce((s,v)=>s+v,0));
  phase='verify chronological inputs';
  const path=folder+'/features.json.gz';
  assert.equal(parent.artifacts[path],features.features.sha256);
  const raw=JSON.parse(verifyArtifact(await readFile(path),features.features,path));
  assert.equal(raw.rows.length,12762);
  const refs=references(raw.rows,rows,reference,referenceInputs,folds);
  phase='earlier games and third-game performance';
  const priorReport=replay(rows,edits,refs);
  assert.equal(hash(json(priorReport)),base.result);
  phase='additive performance flags';
  const additive=evaluate(rows,edits,refs,priorReport);
  assert.equal(hash(json(additive)),base2.result);
  phase='June legal audit and score recovery';
  const diagnostics=await collect(rows,edits,refs,raw,parent,data,verifyArtifact);
  phase='mate outcomes';
  const output=summarize(diagnostics,additive);
  const plain=Buffer.from(JSON.stringify(diagnostics)),packed=gzipSync(plain);
  const evidence={sha256:hash(packed),uncompressedSha256:hash(plain),bytes:packed.length};
  assert(evidence.bytes<16*2**20);
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<3600000);
  const record={stage,revision,task:'train',role:'June legal mate consequences',original:base2.result,evidence,mask:legal.mask,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt:hash(json(data.receipt)),cache:parent.cache,artifacts:parent.artifacts,
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    protocols:parent.protocols,engine:'saved SF19 observations only',seed:471,bootstrap:5000,result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  await writeFile(out+'/evidence.json.gz',packed,{flag:'wx'});
  console.log(out,record.result,durationMs,evidence.bytes);
}
run().catch(error=>{
  console.error('E473 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
