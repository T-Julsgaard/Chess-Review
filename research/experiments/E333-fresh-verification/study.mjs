import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {once} from 'node:events';
import os from 'node:os';
import {Chess} from '../../../lib/chess.js';
import {Engine,engineConfig} from '../../../tools/calibration/engine.mjs';
import {hash,json,read,fingerprints,head} from '../E281-paired-accuracy/panel.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {decode,encode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {rating,side} from '../E325-population-histories/panel.mjs';
import {screened,screen} from '../E332-fresh-brilliant-offers/admission.mjs';
import {classify} from '../E329-brilliant-depth/metrics.mjs';
import {sample,compare} from './metrics.mjs';
import {existsSync} from 'node:fs';
import {atomic} from '../E282-rating-models/evidence.mjs';

const [stage,resume]=process.argv.slice(2),revision=head(),start=Date.now();
if(resume)assert(/^[0-9]{13}$/.test(resume));
assert(['main','replay'].includes(stage)&&/^[0-9a-f]{40}$/.test(revision));
const study='research/experiments/E333-fresh-verification';
const out='research/runs/E333/'+stage+'-'+(resume||start);
const code=await fingerprints([
  ...['plan.md','study.mjs','metrics.mjs','metrics.test.mjs','replay.ps1'].map(k=>study+'/'+k),
  'research/experiments/E329-brilliant-depth/metrics.mjs','research/experiments/E331-verification-cost/metrics.mjs',
  ...['main.json','replay.json','results.json','admission.mjs'].map(k=>screen+'/'+k),
  'tools/calibration/engine.mjs','tools/calibration/engine-host.cjs','tools/calibration/io.mjs',
  'research/experiments/E008-human-quality-curves/code/queries.mjs',
  'research/experiments/E325-population-histories/panel.mjs','lib/chess.js','lib/public-scoring.js',
  'lib/game-statistics.js','lib/variant.js','analysis.js','data/calibration.json',
  'research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E291-error-direction/base.mjs',
  'research/experiments/E282-rating-models/compact.mjs','research/experiments/E282-rating-models/evidence.mjs'
]);
await locked(code,revision);
const {games,entries,records,receipt,provenance}=await screened(revision);
assert(!resume||existsSync(out+'/binding.json'));
await mkdir(out+'/checkpoints',{recursive:true});
const save=(name,value)=>writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
if(resume)assert.deepEqual(await read(out+'/receipt.json'),receipt);
else await save('receipt',receipt);
const selected=records.filter(r=>['ordinary','decisive','near'].includes(r.key));
assert(selected.length>=24);
const path='engine/stockfish-19-lite-single.js';
const budgets=[200000,1000000],workers=4,pilot=sample(selected.length);
const configs=await Promise.all(budgets.map(value=>engineConfig(path,{kind:'nodes',value})));
const binding={revision,stage,provenance,code,configs,workers};
if(resume)assert.deepEqual(await read(out+'/binding.json'),binding);
else await save('binding',binding);
const bound=digest(binding);
console.log('Run location',out,'cases',selected.length);
const results=new Array(selected.length),cache=new Map();
const file=i=>out+'/checkpoints/'+i+'.json';
async function query(engine,history,restricted,budget){
  const key=digest([history,restricted,budget]);
  if(!cache.has(key))cache.set(key,engine.search(history,restricted,budget).then(raw=>{
    const v={...raw,restricted};
    validateSearch(v);
    const packed=encode(v);
    assert.deepEqual(decode(packed),{score:v.score,bestmove:v.bestmove});
    return {key,packed,pv:digest(v.pv),depth:v.depth,nodes:v.nodes,recovered:!!v.exactRecovery};
  }));
  return cache.get(key);
}
let done=0;
async function analyze(i,engine){
  const r=selected[i],{index,ply,offer}=r,g=games[index],history=g.moves.slice(0,ply-1);
  const played=g.moves[ply-1],origin=games[index-index%3];
  assert(!i||selected[i-1].index<index||selected[i-1].index===index&&selected[i-1].ply<ply);
  const b=new Chess();
  for(const u of history)b.move(u);
  assert.equal(b.turn(),side(g));
  assert(b._moves().length>1);
  const tag=digest([bound,i,index,ply,entries[index][0]]);
  const check=pair=>{
    verifyLegal(new Chess(b.fen()),pair,played);
    return classify(pair,played,offer);
  };
  const old=check(entries[index][1][ply-1].map(decode));
  assert.equal(old.key,r.key);assert.equal(old.top,r.top);
  const prev=resume&&existsSync(file(i))?await read(file(i)):null;
  if(prev)assert.equal(prev.digest,digest([tag,prev.pairs]));
  const pairs=[],keys=[];
  for(const [j,{budget}] of configs.entries()){
    let proof=prev?.pairs[j];
    if(!proof){
      proof=[await query(engine,history,null,budget)];
      if(proof[0].packed[0]!==played)proof.push(await query(engine,history,played,budget));
    }
    const pair=proof.map((p,k)=>{
      assert.equal(p.key,digest([history,k?played:null,budget]));
      assert(Number.isSafeInteger(p.nodes)&&p.nodes>0&&Number.isSafeInteger(p.depth)&&p.depth>0);
      assert.match(p.pv,/^[a-f0-9]{64}$/);assert.equal(typeof p.recovered,'boolean');
      if(!cache.has(p.key))cache.set(p.key,Promise.resolve(p));
      return decode(p.packed);
    });
    for(const p of proof)assert.deepEqual(await cache.get(p.key),p);
    keys.push(check(pair).key);pairs.push(proof);
  }
  if(!prev)await atomic(file(i),json({digest:digest([tag,pairs]),pairs}));
  const saved=await read(file(i));
  assert.equal(saved.digest,digest([tag,saved.pairs]));assert.deepEqual(saved.pairs,pairs);
  results[i]={index,ply,game:entries[index][0],top:r.top,under:rating(origin)<2000,general:origin.weight>0,
    from:r.key,middle:keys[0],final:keys[1],proof:pairs[0],reference:pairs[1],voluntary:!!r.other,
    detailChanged:!!r.other&&JSON.stringify(r.offer)!==JSON.stringify(r.other)};
  if(++done%100===0)console.log('Checked',done);
}
const pool=[];
let projected,identity;
const before=Date.now();
try{
  for(let i=0;i<workers;i++)pool.push(new Engine(path));
  const names=await Promise.all(pool.map(async e=>(await e.init(configs[0])).identity));
  assert.equal(new Set(names).size,1);identity=names[0];
  const batch=async ids=>{
    let next=0,stopped=false;
    const jobs=await Promise.allSettled(pool.map(async engine=>{
      try{while(!stopped&&next<ids.length)await analyze(ids[next++],engine)}
      catch(e){stopped=true;throw e}
    }));
    const failed=jobs.find(j=>j.status==='rejected');
    if(failed)throw failed.reason;
  };
  await batch([...pilot]);
  projected=(Date.now()-before)*selected.length/pilot.size;
  console.log('Projected seconds',Math.round(projected/1000));
  assert(projected<=7200000);
  await batch(selected.map((_,i)=>i).filter(i=>!pilot.has(i)));
}finally{
  await Promise.all(pool.map(async engine=>{
    if(engine.child.exitCode!==null||engine.child.signalCode!==null)return;
    const ended=once(engine.child,'exit');engine.close();await ended;
  }));
}
assert.equal(done,selected.length);
const calls=(await Promise.all(cache.values())).reduce((n,r)=>n+1+Number(r.recovered),0);
const baseline=entries.reduce((s,[,packed])=>s+packed.reduce((n,p)=>n+(p?.length??0),0),0);
const result=compare(results,games.length,baseline);
const [bytes,proof]=pack(results);assert(bytes.length<=64*2**20);
await writeFile(out+'/deeper.json.gz',bytes,{flag:'wx'});
await save('results',result);
await locked(code,revision);assert.equal(head(),revision);
const record={stage,revision,code,command:'node '+study+'/study.mjs '+stage+(resume?' '+resume:''),
  role:'independent August sacrifice verification',receipt:hash(json(receipt)),provenance,proof,
  result:hash(json(result)),seed:333,configs,identity,workers,calls,queries:cache.size,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,projected,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
await save('run',record);
console.log(out,record.result,record.durationMs);
