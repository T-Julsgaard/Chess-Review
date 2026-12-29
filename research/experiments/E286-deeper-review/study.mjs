import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {study as prior,names} from '../E285-engine-performance/lines.mjs';
import {study,sample} from './sample.mjs';
import {verify} from './verify.mjs';
import {audit,revise} from './audit.mjs';

const stage=process.argv[2],revision=head(),start=Date.now();
assert(['evaluate','replay'].includes(stage));
const code=await fingerprints([study+'/study.mjs',study+'/audit.mjs',study+'/observations.json',prior+'/results.json']);
committed(code,revision);
const inv=await read(study+'/observations.json');
committed(inv.code,inv.session.revision);
assert.deepEqual(inv.code,await fingerprints(Object.keys(inv.code)));
const {Chess,queries,groups,binding,verifyArtifact,receipt,outcome}=await sample('train');
assert.deepEqual(binding,inv.binding);
assert.equal(inv.id,digest({binding,code:inv.code}));
const file=study+'/searches.json.gz';
const raw=JSON.parse(verifyArtifact(await readFile(file),inv.artifact,file));
const earlier=await read(prior+'/results.json');
assert.equal(hash(json(earlier)),(await read(prior+'/evaluate.json')).result);
const results={};
for(const n of names){
  const k=n==='nodes19'?'sf19':'sf18';
  assert.equal(raw[n].length,queries[n].length);
  const index=new Map(),sample=groups[n];
  for(const [i,p] of raw[n].entries()){
    const q=queries[n][i];
    verify(Chess,q,p,inv.id,n,i);
    index.set(digest(q.history),p.rows);
  }
  assert.equal(index.size,queries[n].length);
  const x=audit(sample.map(row=>revise(row,index,outcome)));
  for(const [group,original] of [['ordinary',earlier[k].human.ordinary],['all',earlier[k].human.all],
    ['self',earlier[k].self],['cross',earlier[k].cross],['elite',earlier[k].human.elite]]){
    assert.equal(x[group].before,original.high);
    assert.equal(x[group].firstBefore,original.first);
    assert.equal(x[group].sides,original.sides);
  }
  results[k]={...x,roots:index.size,calls:raw[n].reduce((s,p)=>s+p.calls,0),
    workerMs:raw[n].reduce((s,p)=>s+p.workerMs,0)};
}
const out='research/runs/E286/'+stage+'-'+start;
await mkdir(out,{recursive:true});
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,seed:285,command:'node '+study+'/study.mjs '+stage,
  collection:hash(json(inv)),receipt:hash(json(receipt)),cpu:os.cpus()[0].model,platform:process.platform,
  node:process.version,result:hash(json(results)),durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
for(const [name,value] of Object.entries({run:meta,results,receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
