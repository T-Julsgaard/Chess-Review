import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {builds,locked} from '../E289-beginner-validation/scores.mjs';
import os from 'node:os';
import {display} from '../E285-engine-performance/performance.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {study as prior,ledger,panel} from '../E299-independent-ranks/panel.mjs';
import {report,measure} from './metrics.mjs';
import {observe} from '../E302-zero-opportunity/metrics.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';

const study='research/experiments/E306-match-rate';
const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const code=await fingerprints([study+'/metrics.mjs',study+'/study.mjs',study+'/plan.md',
  'research/experiments/E302-zero-opportunity/metrics.mjs','research/experiments/E305-rating-preview/summary.mjs',
  'research/experiments/E294-decisive-mistakes/audit.mjs',
  'research/experiments/E293-strength-performance/performance.mjs',
  prior+'/test.json',prior+'/results.json',prior+'/panel.mjs','lib/public-scoring.js',
  'research/experiments/E294-decisive-mistakes/blind.mjs',
  'research/experiments/E294-decisive-mistakes/legal.mjs']);
committed(code,revision);
const parent=await read(prior+'/test.json');
await locked(parent.code,parent.revision);
const primary=await read(prior+'/results.json');
assert.equal(hash(json(primary)),parent.result);
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('test');
const inv=await read(ledger+'/test-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.binding.membership,membership);assert.equal(inv.stage,'test');assert.equal(inv.id,digest(inv.binding));
assert.equal(hash(json(manifest)),inv.binding.dataset);assert.equal(inv.binding.receipt,manifest.receipt);
assert.deepEqual(inv.binding.protocols,await configs());


assert.equal(inv.id,parent.collection);
assert.equal(parent.receipt,hash(json(data.receipt)));
const cal=await read('data/calibration.json');
const entries={},artifacts={};
for(const [e,n] of Object.entries(builds)){
  const path=ledger+'/test-'+n+'.json.gz';
  assert.equal(parent.artifacts[path],inv.files[path].sha256);
  artifacts[path]=inv.files[path].sha256;
  entries[e]=JSON.parse(verifyArtifact(await readFile(path),inv.files[path],path));
  assert.equal(entries[e].length,games.length);
}
const groups=[];
for(const [i,g] of games.entries()){
  const {color,rating}=g.players.find(p=>p.id===g.focal);
  const roots=indices(Chess,g)[color];
  const tactics=audit(Chess,g.moves,color);
  assert.equal(roots.length,tactics.n);
  const row={rating,stratum:g.stratum,general:g.sample==='general',tactics:{rate:tactics.rate},result:result(g)};
  const id=digest(g);
  for(const [e,a] of Object.entries(entries)){
    assert.equal(a[i][0],id);
    const moves=observe(a[i][1],roots,g.moves);
    row[e]=measure(moves,e,rating,cal);
  }
  if(i%3===0)groups.push([]);
  groups.at(-1).push(row);
  if((i+1)%750===0)console.log('Checked',i+1);
}
assert.equal(groups.length,primary.players);
assert.equal(games.length,primary.games);
const results={all:report(groups,true),general:report(groups.filter(g=>g[0].general))};
for(const k of ['below','lower','midLow','midHigh','upper'])results[k]=report(groups.filter(g=>g[0].stratum===k));
const same=groups.flat().filter(r=>r.sf19.context===display(r.rating)).length;
assert.equal(same,primary.sf19.shipped.all.same);
assert.equal(same,388);
const comparisons=[];
for(const e of Object.keys(entries)){
  const errors=groups.map(g=>Math.abs(g.reduce((s,r)=>s+r[e].raw,0)/3-g[0].rating));
  const mae=errors.reduce((a,b)=>a+b,0)/errors.length;
  assert(Math.abs(mae-primary[e].strength.all.shipped.mae)<1e-8);
  const base=primary[e].moves.full;
  assert.equal(base.all.n,results.all.all.pairs);
  assert.equal(base.sameOutcome.n,results.all.sameResult.pairs);
  for(const [k,v] of Object.entries(base.checks))assert.equal(v.n,results[k].all.pairs);
  for(const key of e==='sf19'?['context','moves']:['moves'])
    comparisons.push(results.all.all[e][key].rateMinusRating);
}
assert.equal(results.all.all.pairs,961);
results.stronger=comparisons.every(c=>c.lower>0);
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,command:'node '+study+'/study.mjs '+stage,role:'held-out display diagnostic',
  seed:306,receipt:parent.receipt,collection:inv.id,dataset:parent.dataset,parent:parent.result,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,
  durationMs:Date.now()-start,result:hash(json(results))};
const out='research/runs/E306/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
