import {mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {mean} from '../E282-rating-models/metrics.mjs';
import {prepare,dependencies} from '../E284-high-ratings/train.mjs';
import {additional,ledger as D10} from './extra.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {study} from './panel.mjs';
import {fit,risk} from './candidate.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['train','replay'].includes(stage));
const code=await fingerprints([...dependencies,D10+'/manifest.json',...['plan.md','supplement.md','candidate.mjs','extra.mjs','augmented.mjs','panel.mjs'].map(k=>study+'/'+k)]);
committed(code,revision);
const {data,roster,manifest,games}=await additional();
const {Chess}=await import(pinned('lib/chess.js'));
function rows(role){
  const games=roster[role].filter(g=>g.stratum==='ordinary');
  return games.flatMap(g=>prepare(Chess,g));
}
const pilot=roster.train.filter(g=>g.stratum==='ordinary').slice(0,80).flatMap(g=>prepare(Chess,g));
const smoke=fit(pilot);
assert.equal(pilot.length,160);
for(const r of pilot)assert(Number.isFinite(risk(smoke,r)));
console.log('Pilot passed',pilot.length);
const training=rows('train'),validation=rows('validation');
assert.equal(training.length,20000);assert.equal(validation.length,2400);
// Keep the actual targeted stratum in D010. Feed the original ordinary-training
// route, with the same unit weight, after explicitly verifying the new role.
for(const g of games){
  assert(g.split==='train'&&g.stratum==='targeted');
  for(const row of prepare(Chess,g))training.push({...row,stratum:'ordinary'});
}
assert.equal(training.length,20000+manifest.accounts);
const model=fit(training);
const predicted=validation.map(r=>({rating:r.rating,p:risk(model,r)}));
const bins=[400,800,1000,1400,1800,2200,2500,3501];
const groups=bins.slice(0,-1).map((lo,i)=>{
  const keep=r=>r.rating>=lo&&r.rating<bins[i+1],a=predicted.filter(keep);
  return {lo,training:training.filter(keep).length,validation:a.length,
    meanScore:a.length?mean(a.map(r=>r.p)):null,aboveHalf:a.filter(r=>r.p>=.5).length};
});
const prevalence=mean(training.map(r=>Number(r.rating<1000)));
const brier=fn=>mean(predicted.map(r=>(Number(r.rating<1000)-fn(r))**2));
const development={groups,prevalence,constant:brier(()=>prevalence),model:brier(r=>r.p)};
const raw=Buffer.from(JSON.stringify(model)),gz=gzipSync(raw);
const meta={stage,revision,code,command:'node '+study+'/augmented.mjs '+stage,seed:289,
  dataset:hash(json(manifest)),receipt:hash(json(data.receipt)),cpu:os.cpus()[0].model,
  platform:process.platform,node:process.version,result:hash(json(development)),
  model:{bytes:gz.length,sha256:hash(gz),uncompressedSha256:hash(raw)},
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
assert.deepEqual(code,await fingerprints(Object.keys(code)));
if(stage==='replay'){
  const prior=await read(study+'/augmented.json');
  assert.equal(prior.result,meta.result);assert.deepEqual(prior.model,meta.model);
}
const out='research/runs/E289/'+stage+'-augmented-'+start;
await mkdir(out,{recursive:true});
for(const [file,b] of [['train.json',json(meta)],['model.json.gz',gz],['development.json',json(development)],
  ['receipt.json',json(data.receipt)]])await writeFile(out+'/'+file,b,{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
