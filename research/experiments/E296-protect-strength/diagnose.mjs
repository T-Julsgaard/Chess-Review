// Post-test diagnostic. No test file, new candidate, cutoff search or engine observations.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {permission} from '../E284-high-ratings/source.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {study} from './source.mjs';
import {upper} from './protect.mjs';

const revision=head(),start=Date.now();
const code=await fingerprints(['diagnose.mjs','train.json','protect.mjs','source.mjs'].map(k=>study+'/'+k));
await locked(code,revision);
const {data,verifyArtifact}=await permission('inspect');
const fit=await read(study+'/train.json');
await locked(fit.code,fit.revision);
assert.equal(hash(json({...data.receipt,purpose:'train'})),fit.receipt);
const path=study+'/reference.json.gz';
const rows=JSON.parse(verifyArtifact(await readFile(path),fit.reference,path));
assert.equal(rows.length,600);
const sample=rows.map(({signal,rating},i)=>{
  const other=rows.filter((_,j)=>i!==j);
  const a=upper(other,signal),b=upper(other,signal,.75);
  assert(a.value>=b.value);
  return {signal,rating,margin:a.value-signal,margin75:b.value-signal,
    cap:a.value,cap75:b.value,miss:a.value<rating};
});
const quantiles=a=>{
  a.sort((x,y)=>x-y);
  return [.1,.5,.9].map(p=>a[Math.ceil(a.length*p)-1]);
};
const summarize=a=>({n:a.length,signal:quantiles(a.map(r=>r.signal)),rating:quantiles(a.map(r=>r.rating)),
  misses:a.filter(r=>r.miss).length,margin:quantiles(a.map(r=>r.margin)),
  margin75:quantiles(a.map(r=>r.margin75)),cap:quantiles(a.map(r=>r.cap)),cap75:quantiles(a.map(r=>r.cap75)),
  below800:a.filter(r=>r.rating<800).length,below1000:a.filter(r=>r.rating<1000).length});
sample.sort((a,b)=>a.signal-b.signal);
const result={all:summarize(sample),lowest60:summarize(sample.slice(0,60))};
const out='research/runs/E296/diagnose-'+start;
await mkdir(out,{recursive:true});
const meta={revision,code,command:'node '+study+'/diagnose.mjs',role:'descriptive calibration only',
  source:fit.reference.sha256,receipt:hash(json(data.receipt)),durationMs:Date.now()-start,
  platform:process.platform,node:process.version,result,checksum:hash(json(result))};
await writeFile(out+'/receipt.json',json(data.receipt),{flag:'wx'});
await writeFile(out+'/diagnostic.json',json(meta),{flag:'wx'});
console.log(out,JSON.stringify(result));
