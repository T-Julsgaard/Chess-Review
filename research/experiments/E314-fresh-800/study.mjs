import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed,decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {measure} from '../E313-narrow-peers/model.mjs';
import {contextualRating,movesOnlyRating} from '../../../lib/public-scoring.js';
import {study,ledger,panel,rating,side} from './panel.mjs';
import {key,skip} from './sparse.mjs';
import {report} from './metrics.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const prior='research/experiments/E313-narrow-peers';
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('test');
const code=await fingerprints([...['plan.md','panel.mjs','prior.mjs','study.mjs','metrics.mjs','sparse.mjs',
  'panel.test.mjs','sparse.test.mjs','metrics.test.mjs','replay.ps1'].map(f=>study+'/'+f),
  ledger+'/test-scores.json',ledger+'/manifest.json',ledger+'/registration-replay.json',
  prior+'/train.json',prior+'/replay.json','research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E281-paired-accuracy/panel.mjs','lib/public-scoring.js','data/calibration.json']);
committed(code,revision);
const replay=await read(ledger+'/registration-replay.json');
for(const k of Object.keys(manifest))if(!['command','durationMs','peakKiB'].includes(k))
  assert.deepEqual(manifest[k],replay[k],k);
assert.equal(manifest.accounts,4*games.length/3);
assert.equal(manifest.counts.frames,367);
const inv=await read(ledger+'/test-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.binding.membership,membership);assert.equal(inv.stage,'test');
assert.equal(inv.id,digest(inv.binding));assert.equal(inv.binding.dataset,hash(json(manifest)));
assert.equal(inv.binding.receipt,manifest.receipt);assert.deepEqual(inv.binding.protocols,await configs());

const fit=await read(prior+'/train.json'),check=await read(prior+'/replay.json');
await locked(fit.code,fit.revision);
for(const k of ['model','code','inputs','receipt','result'])assert.deepEqual(fit[k],check[k],k);
assert.equal(fit.receipt,hash(json({...data.receipt,purpose:'train'})));
const artifact=async(path,entry)=>JSON.parse(verifyArtifact(await readFile(path),entry,path));
const models=await artifact(prior+'/models.json.gz',fit.model);
const cal=await read('data/calibration.json'),file=ledger+'/test-nodes19.json.gz';
const entries=await artifact(file,inv.files[file]);
assert.equal(entries.length,games.length);
const seen=new Map(),coverage={roots:0,skipped:0,repeated:0,queries:0};
const roots=games.map((g,i)=>{
  const [id,rows]=entries[i];
  assert.equal(id,digest(g));assert.equal(rows.length,g.moves.length);
  const a=indices(Chess,g)[side(g)],selected=new Set(a.map(x=>x.ply));
  const board=new Chess(),history=[];
  for(const [j,pair] of rows.entries()){
    const u=g.moves[j];
    if(!selected.has(j)){skip(board,pair,u);coverage.skipped++}
    else{
      coverage.roots++;
      const decoded=pair.map(decode);
      verifyLegal(board,decoded,u);
      for(const [k,row] of decoded.entries()){
        const token=key(history,k?u:null);
        coverage.queries++;
        if(seen.has(token)){assert.deepEqual(seen.get(token),row);coverage.repeated++}
        else seen.set(token,row);
      }
    }
    history.push(u);
  }
  return a;
});
seen.clear();
assert.equal(coverage.roots,inv.stats.nodes19.plies);
assert.equal(coverage.roots,inv.stats.nodes19.totalPlies);
console.log('Verified focal coverage',coverage);
const groups=[];
for(const [i,g] of games.entries()){
  if(i%3===0)groups.push([]);
  const moves=decisions(entries[i][1],roots[i],g.moves,cal.quality);
  const {rate,n,adverse}=audit(Chess,g.moves,side(g));
  assert.equal(n,moves.length);
  const r=measure(moves,rating(g),models,cal,true);
  const c=contextualRating(r.rating,r.q.five,n,models.five);
  assert.equal(c.rating,r.five.raw);assert(c.adjusted&&c.percentile>0&&c.percentile<1);
  groups.at(-1).push({...r,player:groups.length,month:g.sourceMonth,result:result(g),tactics:{rate,n,adverse},
    percentile:c.percentile,movesRaw:movesOnlyRating(moves,cal.movesOnly.sf19.model)});
  if((i+1)%500===0)console.log('Scored',i+1);
}
const results={coverage,...report(groups)};
assert.equal(results.composition.decisions,coverage.roots);
assert.equal(results.screen.players,manifest.quotas.lower);
assert.deepEqual(code,await fingerprints(Object.keys(code)));
assert.equal(revision,head());
const meta={stage,revision,code,command:'node '+study+'/study.mjs '+stage,role:'independent confirmation',
  seed:311,receipt:hash(json(data.receipt)),collection:inv.id,dataset:hash(json(manifest)),
  membership,artifacts:{[file]:inv.files[file].sha256,[prior+'/models.json.gz']:fit.model.sha256},
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,
  durationMs:Date.now()-start,result:hash(json(results))};
const out='research/runs/E314/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
