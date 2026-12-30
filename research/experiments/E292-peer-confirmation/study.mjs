import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed,decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {evidence,features} from '../E282-rating-models/features.mjs';
import {mean} from '../E282-rating-models/metrics.mjs';
import {choice} from '../E285-engine-performance/performance.mjs';
import {builds,locked} from '../E289-beginner-validation/scores.mjs';
import {study as prior} from '../E291-error-direction/base.mjs';
import {study,ledger,panel,focal} from './panel.mjs';
import {estimator,option,evaluate} from './metrics.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const code=await fingerprints([study+'/plan.md',study+'/study.mjs',study+'/metrics.mjs',study+'/panel.mjs',
  ledger+'/test-scores.json',ledger+'/manifest.json','data/calibration.json',
  'research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E285-engine-performance/performance.mjs',
  ...['base.mjs','context.mjs','prepare.json','followup.json','context-results.json'].map(k=>prior+'/'+k),
  ...['compact','evidence','features','metrics','peers'].map(k=>'research/experiments/E282-rating-models/'+k+'.mjs')]);
committed(code,revision);
const {data,verifyArtifact,games,manifest,Chess}=await panel('test');
const inv=await read(ledger+'/test-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.stage,'test');assert.equal(inv.id,digest(inv.binding));
assert.equal(hash(json(manifest)),inv.binding.dataset);assert.equal(inv.binding.receipt,manifest.admission);
assert.deepEqual(inv.binding.protocols,await configs());
const before=await read(prior+'/prepare.json'),follow=await read(prior+'/followup.json');
for(const t of [before,follow]){
  await locked(t.code,t.revision);
  assert.equal(t.receipt,hash(json({...data.receipt,purpose:'train'})));
}
const development=await read(prior+'/context-results.json');
assert.equal(hash(json(development)),follow.result);assert.equal(before.rows.sha256,follow.source);
const file=prior+'/rows.json.gz',artifacts={[file]:before.rows.sha256};
const rows=JSON.parse(verifyArtifact(await readFile(file),before.rows,file));
assert.equal(rows.length,8100);
const calibration=await read('data/calibration.json'),results={games:games.length,option};
for(const [e,n] of Object.entries(builds)){
  assert(development[e].peers.alternatives.some(x=>x.pass&&json(x.setting)===json(option)));
  const score=estimator(rows,e),observed=[];
  const path=ledger+'/test-'+n+'.json.gz';
  artifacts[path]=inv.files[path].sha256;
  const entries=JSON.parse(verifyArtifact(await readFile(path),inv.files[path],path));
  assert.equal(entries.length,games.length);
  let unchanged=0;
  for(const [i,g] of games.entries()){
    const [id,packed]=entries[i];
    assert.equal(id,digest(g));assert.equal(packed.length,g.moves.length);
    const pairs=packed.map(pair=>pair.map(decode)),b=new Chess();
    for(const [j,pair] of pairs.entries())verifyLegal(b,pair,g.moves[j]);
    const sides=evidence(Chess,g.moves,g.clock,g.timeControl,pairs,calibration.quality);
    for(const [j,{rating,color}] of g.players.entries()){
      const target=focal(g.id)===j;
      if(!target&&rating<1000)continue;
      const moves=sides[color],x=features(moves,g.timeControl);
      assert.equal(x.n,g.decisionCounts[color]);
      const quality=-mean(moves.map(r=>{
        const {wdl,cp}=choice(pairs[r.ply-1],calibration.quality.outcome);
        assert.equal(wdl,r.loss);
        return (wdl+cp)/2;
      }));
      const v=score(rating,x.context,quality);
      if(!target){unchanged++;continue}
      assert(rating<1000);
      observed.push({game:i,band:g.stratum,...v});
    }
    if((i+1)%250===0)console.log(e,'checked',i+1);
  }
  assert.equal(observed.length,games.length);
  results[e]={...evaluate(observed,manifest.quotas),unchanged};
}
results.pass=Object.keys(builds).every(e=>results[e].pass);
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,seed:292,command:'node '+study+'/study.mjs '+stage,
  dataset:hash(json(manifest)),collection:inv.id,receipt:hash(json(data.receipt)),cpu:os.cpus()[0].model,
  platform:process.platform,node:process.version,result:hash(json(results)),durationMs:Date.now()-start,
  peakKiB:process.resourceUsage().maxRSS};
const out='research/runs/E292/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
