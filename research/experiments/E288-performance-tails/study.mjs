import {mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {study,ledger,panel,won} from './panel.mjs';
import {builds,dependencies,locked,reviewer} from './scores.mjs';
import {lookup,evaluate} from './measure.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const code=await fingerprints([...dependencies,study+'/study.mjs',study+'/measure.mjs',
  study+'/train.json',ledger+'/scores.json',ledger+'/manifest.json']);
committed(code,revision);
const inv=await read(ledger+'/scores.json'),train=await read(study+'/train.json');
await locked(train.code,train.revision);
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.id,digest(inv.binding));assert.deepEqual(inv.binding.protocols,await configs());
const access=await panel('test'),{games,manifest,data}=access;
assert.equal(hash(json(manifest)),inv.binding.dataset);
assert.equal(inv.binding.receipt,manifest.admission);
assert.equal(hash(json({...data.receipt,purpose:'train'})),train.receipt);
const {score,artifact,artifacts}=await reviewer(access);
const ref=await artifact(study+'/reference.json.gz',train.reference);
assert.equal(ref.length,train.sides);
const ranks=lookup(ref),names=Object.values(builds),scores={};
for(const name of names){
  const file=ledger+'/'+name+'.json.gz';
  scores[name]=await artifact(file,inv.files[file]);
  assert.equal(scores[name].length,games.length);
}
const pairs=[];
for(let i=0;i<games.length;i+=2){
  const pair={id:i/2,band:games[i].stratum};
  for(const j of [i,i+1]){
    const g=games[j],p=g.players.find(x=>x.id===g.focal);
    const rows=score(g,Object.fromEntries(names.map(n=>[n,scores[n][j]])),p.id);
    assert.equal(rows.length,1);assert.equal(rows[0].rating,p.rating);
    const key=won(g,p)?'win':'loss';
    assert(!pair[key]);pair[key]=ranks(rows[0]);
  }
  assert(pair.win&&pair.loss);pairs.push(pair);
}
assert.equal(pairs.length*3,manifest.accounts);
const results=evaluate(pairs),out='research/runs/E288/'+stage+'-'+start;
await mkdir(out,{recursive:true});
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,seed:288,command:'node '+study+'/study.mjs '+stage,
  dataset:hash(json(manifest)),collection:hash(json(inv)),receipt:hash(json(data.receipt)),
  cpu:os.cpus()[0].model,platform:process.platform,node:process.version,result:hash(json(results)),
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
