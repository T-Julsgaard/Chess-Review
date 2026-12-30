import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {builds,locked,reviewer,dependencies} from '../E289-beginner-validation/scores.mjs';
import os from 'node:os';
import {display} from '../E285-engine-performance/performance.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {study,ledger,panel} from './panel.mjs';
import {report,measure,observe} from '../E302-zero-opportunity/metrics.mjs';
import {check,warning} from '../E303-beginner-evidence/ranges.mjs';
import {study as prior} from '../E303-beginner-evidence/panel.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const code=await fingerprints([...dependencies,...['plan.md','study.mjs',
  'panel.mjs','prior.mjs'].map(f=>study+'/'+f),
  ...['ranges.mjs','calibration.json','ranges.json'].map(f=>prior+'/'+f),
  ledger+'/test-scores.json',ledger+'/manifest.json',
  'research/experiments/E302-zero-opportunity/metrics.mjs',
  'research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E294-decisive-mistakes/blind.mjs',
  'research/experiments/E294-decisive-mistakes/legal.mjs']);
committed(code,revision);
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('test');
const inv=await read(ledger+'/test-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.binding.membership,membership);assert.equal(inv.stage,'test');assert.equal(inv.id,digest(inv.binding));
assert.equal(hash(json(manifest)),inv.binding.dataset);assert.equal(inv.binding.receipt,manifest.receipt);
assert.deepEqual(inv.binding.protocols,await configs());

const parent=await read(prior+'/calibration.json'),model=await read(prior+'/ranges.json');
await locked(parent.code,parent.revision);
assert.equal(parent.result,hash(json(model)));
assert.equal(parent.receipt,hash(json({...data.receipt,purpose:'train'})));
const {score,artifact,artifacts}=await reviewer({data,verifyArtifact,Chess});
const cal=await read('data/calibration.json'),entries={};
for(const n of Object.values(builds)){
  const path=ledger+'/test-'+n+'.json.gz';
  entries[n]=await artifact(path,inv.files[path]);
  assert.equal(entries[n].length,games.length);
}

const rows=[];
for(const [i,g] of games.entries()){
  const {color,rating}=g.players.find(p=>p.id===g.focal);
  const roots=indices(Chess,g)[color];
  assert(rating<800);
  const row={person:i,rating:display(rating),source:g.sourceMonth};
  const a=score(g,Object.fromEntries(Object.keys(entries).map(k=>[k,entries[k][i]])),g.focal);
  assert.equal(a.length,1);const estimate=a[0];
  assert.equal(estimate.rating,rating);
  for(const [e,n] of Object.entries(builds)){
    const moves=observe(entries[n][i][1],roots,g.moves);
    row[e]=measure(moves,e,rating,cal);
    if(row[e].tail>=3){
      assert.equal(row[e].moves.after,display(estimate[e].shipped));
      if(e==='sf19'&&row[e].context.after!==null)assert.equal(row[e].context.after,display(estimate[e].contextRating));
    }
  }
  row.result=result(g);
  rows.push({row,estimate});
  if(rows.length%500===0)console.log('Scored',rows.length);
}
const groups={};
for(const key of ['all','2026-06','2026-07','2026-08']){
  const a=rows.filter(({row:r})=>key==='all'||r.source===key);
  groups[key]={evidence:report(a.map(x=>x.row)),strength:check(a.map(x=>x.estimate),model)};
}
assert.equal(groups.all.evidence.players,manifest.games);
assert.equal(Object.values(groups).slice(1).reduce((n,g)=>n+g.evidence.games,0),manifest.games);
const results={groups,warning:warning(groups.all,75)};
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,command:'node '+study+'/study.mjs '+stage,role:'independent confirmation',
  seed:null,receipt:hash(json(data.receipt)),collection:inv.id,dataset:hash(json(manifest)),calibration:parent.result,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,
  durationMs:Date.now()-start,result:hash(json(results))};
const out='research/runs/E304/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
