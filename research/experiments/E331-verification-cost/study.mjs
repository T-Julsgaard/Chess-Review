import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {once} from 'node:events';
import os from 'node:os';
import {Chess} from '../../../lib/chess.js';
import {Engine,engineConfig} from '../../../tools/calibration/engine.mjs';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {decode,encode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {rating,side} from '../E321-sf19-histories/panel.mjs';
import {screened,screen} from '../E328-real-brilliant-labels/admission.mjs';
import {classify,delta,summarize} from '../E329-brilliant-depth/metrics.mjs';
import {report} from './metrics.mjs';
import {gunzipSync} from 'node:zlib';
const middle='research/experiments/E329-brilliant-depth';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&/^[0-9a-f]{40}$/.test(revision));
const study='research/experiments/E331-verification-cost';
const out='research/runs/E331/'+stage+'-'+start;
const code=await fingerprints([
  ...['plan.md','study.mjs','metrics.mjs','metrics.test.mjs','replay.ps1'].map(k=>study+'/'+k),
  ...['main.json','replay.json','results.json','metrics.mjs'].map(k=>middle+'/'+k),
  'research/experiments/E328-real-brilliant-labels/admission.mjs',
  ...['main.json','replay.json','results.json','metrics.mjs'].map(k=>screen+'/'+k),
  'tools/calibration/engine.mjs','tools/calibration/engine-host.cjs','tools/calibration/io.mjs',
  'research/experiments/E008-human-quality-curves/code/queries.mjs',
  'research/experiments/E321-sf19-histories/panel.mjs','lib/chess.js','lib/public-scoring.js',
  'lib/game-statistics.js','lib/variant.js','analysis.js','data/calibration.json',
  'research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E291-error-direction/base.mjs',
  'research/experiments/E282-rating-models/compact.mjs','research/experiments/E282-rating-models/evidence.mjs'
]);
await locked(code,revision);
const {games,entries,records,receipt,provenance}=await screened(revision);
await mkdir(out,{recursive:true});
const save=(name,value)=>writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
await save('receipt',receipt);
const selected=records.filter(r=>['ordinary','decisive','near'].includes(r.key));
assert.equal(selected.length,265);
const calibration=await read('data/calibration.json');
assert.equal(calibration.clsWp?.good??2,2);
const a=await read(middle+'/main.json'),b=await read(middle+'/replay.json');
assert.equal(a.stage,'main');assert.equal(b.stage,'replay');
for(const k of ['revision','code','provenance','receipt','proof','config','result','calls','hits'])assert.deepEqual(a[k],b[k]);
assert.deepEqual(a.provenance,provenance);
assert.equal(a.receipt,hash(json(receipt)));
assert.equal(a.hits,0);
await locked(a.code,a.revision);
const compressed=await readFile(middle+'/deeper.json.gz');
assert.equal(compressed.length,a.proof.bytes);
assert(compressed.length<=16*2**20);
assert.equal(hash(compressed),a.proof.sha256);
const uncompressed=gunzipSync(compressed,{maxOutputLength:32*2**20});
assert.equal(hash(uncompressed),a.proof.uncompressedSha256);
const earlier=JSON.parse(uncompressed);
assert.equal(earlier.length,selected.length);
assert.equal(a.result,hash(json(await read(middle+'/results.json'))));
assert.equal(hash(json(summarize(earlier))),a.result);
const budget={kind:'nodes',value:1000000};
const enginePath='engine/stockfish-19-lite-single.js';
const config=await engineConfig(enginePath,budget);
assert.deepEqual({...config,budget:{kind:'nodes',value:200000}},a.config);
const engine=new Engine(enginePath);
let calls=0,hits=0,projected,identity;
const cache=new Map(),rows=[],comparison=[];
let engineMs;
try{
  ({identity}=await engine.init(config));
  const before=Date.now();
  for(const [i,r] of selected.entries()){
    const {index,ply,offer}=r,g=games[index],history=g.moves.slice(0,ply-1);
    const played=g.moves[ply-1],startGame=games[index-index%3];
    assert(i===0||index>selected[i-1].index||index===selected[i-1].index&&ply>selected[i-1].ply);
    const board=new Chess();
    for(const move of history)board.move(move);
    assert(board.turn()===side(g)&&board._moves().length>1);
    const original=entries[index][1][ply-1].map(decode);
    const local=classify(original,played,offer);
    assert.equal(local.key,r.key);assert.equal(local.top,r.top);
    verifyLegal(new Chess(board.fen()),original,played);
    const mid=earlier[i];
    assert.equal(mid.index,index);assert.equal(mid.ply,ply);assert.equal(mid.game,entries[index][0]);
    const priorPair=mid.proof.map((row,j)=>{
      assert.equal(row.key,digest([history,j?played:null]));
      assert(Number.isInteger(row.nodes)&&row.nodes>0&&Number.isInteger(row.depth)&&row.depth>0);
      return decode(row.packed);
    });
    verifyLegal(new Chess(board.fen()),priorPair,played);
    const previous=classify(priorPair,played,offer);
    const changes=delta(local,previous);
    for(const [k,v] of Object.entries(changes))assert.equal(mid[k],v);
    const request=async restricted=>{
      const key=digest([history,restricted]);
      if(cache.has(key)){hits++;return cache.get(key)}
      const result={...await engine.search(history,restricted,budget),restricted};
      calls+=result.exactRecovery?2:1;
      validateSearch(result);
      const packed=encode(result);
      assert.deepEqual(decode(packed),{score:result.score,bestmove:result.bestmove});
      const proof={packed,nodes:result.nodes,depth:result.depth,recovered:!!result.exactRecovery,
        pv:digest(result.pv),key};
      cache.set(key,proof);
      return proof;
    };
    const best=await request(null),proof=[best];
    if(best.packed[0]!==played)proof.push(await request(played));
    const deeper=proof.map(p=>decode(p.packed));
    verifyLegal(board,deeper,played);
    const stable=classify(deeper,played,offer);
    const reply=g.moves[ply];
    let accepted=null;
    if(reply){
      const response=board.move(reply);
      accepted=response.captured===offer.type&&response.to===offer.square;
    }
    const stationary=offer.square!==played.slice(2,4);
    if(r.key!=='near'){
      assert.equal(r.stationary,stationary);assert.equal(r.accepted,accepted);
    }
    rows.push({index,ply,game:entries[index][0],proof,top:r.top,stationary,accepted,
      general:startGame.weight>0,under:rating(startGame)<2000,...delta(local,stable)});
    const current=rows.at(-1);
    for(const k of ['general','under','top','accepted','stationary'])assert.equal(current[k],mid[k]);
    comparison.push({...mid,middle:previous.key,final:stable.key,voluntary:!!r.other});
    if(i===11){
      projected=(Date.now()-before)*selected.length/12;
      console.log('Projected seconds',Math.round(projected/1000));
      assert(projected<=90*60000);
    }
    if(i%50===49)console.log('Scored',i+1);
  }
  engineMs=Date.now()-before;
}finally{
  if(engine.child.exitCode===null&&engine.child.signalCode===null){
    const ended=once(engine.child,'exit');engine.close();await ended;
  }
}
const baseline=entries.reduce((s,[,packed])=>s+packed.reduce((n,p)=>n+(p?.length??0),0),0);
assert.equal(baseline,132938);
const result=report(comparison,games.length,baseline);
assert.equal(result.cost.wide.queries+result.cost.wide.recoveries,a.calls);
const [bytes,proof]=pack(rows);
assert(bytes.length<=16*2**20);
await writeFile(out+'/million.json.gz',bytes,{flag:'wx'});
await save('results',result);
await locked(code,revision);
const record={stage,revision,code,command:'node '+study+'/study.mjs '+stage+' '+revision,
  role:'exposed test verification cost',earlier:a.proof,engineMs,receipt:hash(json(receipt)),provenance,proof,
  result:hash(json(result)),seed:null,enginePath,config,identity,calls,hits,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,projected,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
await save('run',record);
console.log(out,record.result,record.durationMs);
