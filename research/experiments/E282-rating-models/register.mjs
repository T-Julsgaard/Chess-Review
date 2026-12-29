import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import {hash,json,read,head,fingerprints,collectorFiles} from '../E281-paired-accuracy/panel.mjs';
import {study,cohort,ledger} from './panel.mjs';
import {names,configs,imports,queue,root,digest,unpack,validate} from './evidence.mjs';
import {committed,encode,decode,verifyLegal} from './compact.mjs';

const start=Date.now(),revision=head(),out='research/runs/E282/register-'+start;
const code=await fingerprints([study+'/register.mjs',study+'/compact.mjs',study+'/features.mjs',
  'lib/public-scoring.js','data/calibration.json']);
committed(code,revision);
const base=await cohort('collect');
const {binding,session}=await read(root+'/header.json');
const protocols=await configs();
const {parents,caches}=await imports(base,protocols);
const inputs=await fingerprints([...collectorFiles,study+'/panel.mjs',study+'/evidence.mjs',
  study+'/runner.mjs','research/experiments/E008-human-quality-curves/code/queries.mjs']);
committed(inputs,session.revision);
assert.deepEqual(binding,{protocols,code:inputs,parents,dataset:hash(json(base.d004)),
  admission:base.receipt,seed:282,limit:12,role:'blind raw collection only'});
const inventory=await read(root+'/inventory.json'),runHash=digest(binding);
assert.equal(inventory.runHash,runHash);
assert.equal(Object.keys(inventory.files).length,12151);
await mkdir(out,{recursive:true});
await writeFile(out+'/receipt.json',json(base.receipt));
const files={},totals={};
for(const name of names){
  const games=queue(base.games,name),stats={total:games.length,totalPlies:0,done:0,workerMs:0,compressed:0,plies:0,calls:0,hits:0};
  const roles={train:[],validation:[],test:[]};
  for(const [index,g] of games.entries()){
    const file=name+'/'+String(index).padStart(4,'0')+'.json.gz';
    const bytes=await readFile(root+'/'+file);
    assert.deepEqual(inventory.files[file],{bytes:bytes.length,sha256:hash(bytes)},file);
    const payload=unpack(bytes,{runHash,protocol:name,index,game:digest(g)});
    validate(payload,g);
    const board=new base.Chess();
    const compact=payload.rows.map((rows,i)=>{
      verifyLegal(board,rows,g.moves[i]);
      return rows.map(row=>{
        if(row.source){
          const previously=caches[name].get(g.moves.slice(0,i).join(' ')+'|'+(row.restricted||''));
          assert(previously&&row.source===previously.source);
          assert.deepEqual(row.score,previously.score);
          assert.equal(row.bestmove,previously.bestmove);
        }
        const values=encode(row);
        assert.deepEqual(decode(values),{bestmove:row.bestmove,score:row.score});
        return values;
      });
    });
    roles[g.split].push([digest(g),compact]);
    stats.done++;stats.totalPlies+=g.moves.length;stats.plies+=payload.rows.length;
    stats.compressed+=bytes.length;
    for(const k of ['workerMs','calls','hits'])stats[k]+=payload[k];
  }
  const {identity,...measured}=inventory.totals[name];
  assert.deepEqual(measured,stats);
  totals[name]=stats;
  for(const [role,games] of Object.entries(roles)){
    const bytes=Buffer.from(JSON.stringify(games)),compressed=gzipSync(bytes,{level:6});
    const file=ledger+'/'+name+'-'+role+'.json.gz';
    files[file]={games:games.length,sha256:hash(compressed),bytes:compressed.length,uncompressedSha256:hash(bytes)};
    await writeFile(out+'/'+file.split('/').at(-1),compressed,{flag:'wx'});
  }
  console.log(name,stats.done,'verified');
}
const entry={format:'E282-scores-v1',command:'node '+study+'/register.mjs',revision,code,runHash,session,
  inventory:hash(json(inventory)),admission:hash(json(base.receipt)),dataset:binding.dataset,parents,inputs,
  protocols,seed:282,role:'raw registration only',node:process.version,cpu:os.cpus()[0].model,totals,files,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
await writeFile(out+'/observations.json',json(entry),{flag:'wx'});
for(const file of [...Object.keys(files),ledger+'/observations.json'])
  await writeFile(file,await readFile(out+'/'+file.split('/').at(-1)),{flag:'wx'});
console.log('Registered',hash(json(entry)),Object.values(files).reduce((s,f)=>s+f.bytes,0),entry.durationMs);
