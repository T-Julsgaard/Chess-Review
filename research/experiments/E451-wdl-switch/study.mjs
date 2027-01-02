import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {resolve,basename} from 'node:path';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {atomic,digest} from '../E282-rating-models/evidence.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {workers,collect,unpack,budget} from '../E449-deeper-feedback/deeper.mjs';
import {inputs} from './inputs.mjs';
import {evaluate} from './selection.mjs';

const self='research/experiments/E451-wdl-switch',root='research/runs/E451';
let phase='admission';
async function seed(added,proof,configs,binding,external,stage){
  const imported={};
  for(const [name,path] of [['sf19','engine/stockfish-19-lite-single.js'],['sf18','engine/stockfish-nnue.js']]){
    const config=configs[name],tag=digest([binding,stage,path,config]);
    const dir=external+'/'+stage+'/'+tag;
    await mkdir(dir,{recursive:true});
    const old=new Map(proof.flatMap(r=>r[name]).map(v=>[v.key,v]));
    const hits=new Set();
    for(const {history,played} of added)for(const restricted of [null,played]){
      const key=digest([config.majorVersion,history,restricted,budget]);
      if(hits.has(key)||!old.has(key))continue;
      const record=old.get(key),file=dir+'/'+key+'.json';
      if(!existsSync(file))await atomic(file,json({record,digest:digest([tag,record])}));
      assert.deepEqual(unpack(await read(file),key,restricted,tag),record);
      hits.add(key);
    }
    imported[name]=hits.size;
  }
  return imported;
}
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),workers);
  const external=resolve(process.env.E451_RUN);
  assert.match(basename(external),/^[0-9a-f]{32}$/);
  assert.equal(resolve('../..'),external);
  const access=await permission('train');
  const {analysis,parent,deep,entries,added,proof:prior,Chess,baseline}=await inputs(root,access);
  const records=await fingerprints(['E447-missing-comparisons','E448-early-feedback',
    'E449-deeper-feedback','E450-severity-crossings'].flatMap(d=>['','-replay','-results'].map(s=>
      'research/experiments/'+d+'/train'+s+'.json')));
  const code={...analysis.code,...await fingerprints(['study.mjs','plan.md','replay.ps1','inputs.mjs',
    'selection.mjs','study.test.mjs'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  const receipt=hash(json(access.data.receipt)),selection=digest(added);
  const binding=digest({revision,selection,receipt,code,records,workers});
  phase='import matching search evidence';
  const imported=await seed(added,prior,deep.configs,binding,external,stage);
  console.log('Additional decisions',added.length,'imported',imported);
  phase='new WDL selections';
  const searches=await collect(added,Chess,binding,external,stage);
  if(!searches){process.exitCode=75;return;}
  assert.deepEqual(searches.configs,deep.configs);
  const {summary,results}=searches;
  phase='paired comparisons';
  const output=evaluate(entries,prior,results,baseline);
  const raw=Buffer.from(JSON.stringify(results)),compressed=gzipSync(raw);
  assert(compressed.length<16*2**20);
  const proof={bytes:compressed.length,sha256:hash(compressed),uncompressedSha256:hash(raw)};
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<7500000);
  const record={stage,revision,task:'train',role:'June WDL only decisions',original:analysis.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,events:parent.events,selection,binding,artifacts:parent.artifacts,proof,
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,fitMembership:parent.fitMembership,
    workers,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    configs:searches.configs,summary,imported,prior:deep.proof,seed:[451,551,651],bootstrap:5000,result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  await writeFile(out+'/proof.json.gz',compressed,{flag:'wx'});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:access.data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  console.log(out,record.result,durationMs);
}
run().catch(error=>{
  console.error('E451 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
