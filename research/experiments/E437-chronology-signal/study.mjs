import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {report} from './sequence.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {checkPair,fitOnly} from '../E378-grid-bound/study.mjs';
import {admit} from '../E416-four-forecasts/admit.mjs';

const self='research/experiments/E437-chronology-signal';
let phase='June admission';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  const own=['study.mjs','plan.md','sequence.mjs','study.test.mjs','replay.ps1'].map(f=>self+'/'+f);
  own.push('research/experiments/E416-four-forecasts/admit.mjs');
  const {rows,prior,data,code,records,receipt,source}=await admit(revision,own,process.env.E437_CACHE);
  phase='three direct estimates';
  const june='research/experiments/E325-population-histories';
  const fs=['','-replay','-results'].map(s=>june+'/features'+s+'.json');
  Object.assign(records,await fingerprints(fs));
  await locked(records,revision);
  const feats=await read(fs[0]);
  checkPair(feats,await read(fs[1]),receipt,'features',records[fs[2]]);
  for(const key of ['dataset','membership','collection'])assert.equal(source[key],feats[key]);
  assert(code['research/experiments/E413-rank-pace/ridge.mjs']);
  const {verifyArtifact}=await permission('train');
  const file=june+'/features.json.gz';
  assert.equal(source.artifacts[file],feats.features.sha256);
  const archive=JSON.parse(verifyArtifact(await readFile(file),feats.features,file));
  assert(archive.rows.every((r,i)=>r.role===(i<10445?'fit':'cal')));
  archive.rows=fitOnly(archive.rows);
  const {unpack}=await import('../E325-population-histories/inputs.mjs');
  const third=unpack(archive,true).map(r=>({start:r.y,y:r.gameY[2],sample:r.sample,B:r.direct,S:r.x.single[2].shipped}));
  assert.equal(digest(third),source.priorProof.outputs);
  const general=third.filter(r=>r.sample==='general');
  assert.equal(general.length,10000);
  const joined=rows.map((r,j)=>{
    const g=general[j];
    assert.equal(g.y,r.y);
    assert.equal(g.B.reduce((s,v)=>s+v,0)/3,r.B);
    return {...r,game:g.B,start:g.start};
  });
  phase='chronology refits';
  const results=report(joined,prior);
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June chronology signal',original:source.result,artifacts:{[file]:feats.features.sha256},joined:digest(joined),
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,cache:source.cache,features:source.features,
    dataset:source.dataset,collection:source.collection,membership:source.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:source.engine,seed:{...source.seed,permutations:437,intervals:1437},result,durationMs};
  const out='research/runs/E437/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<4*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E437 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
