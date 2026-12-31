import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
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
import {classify,delta,summarize} from './metrics.mjs';

const [stage,revision]=process.argv.slice(2),start=Date.now();
assert(['main','replay'].includes(stage)&&/^[0-9a-f]{40}$/.test(revision));
const study='research/experiments/E329-brilliant-depth';
const out='research/runs/E329/'+stage+'-'+start;
const code=await fingerprints([
  ...['plan.md','study.mjs','metrics.mjs','metrics.test.mjs','replay.ps1'].map(k=>study+'/'+k),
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
const budget={kind:'nodes',value:200000};
const enginePath='engine/stockfish-19-lite-single.js';
const config=await engineConfig(enginePath,budget);
const engine=new Engine(enginePath);
let calls=0,hits=0,projected,identity;
const cache=new Map(),rows=[];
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
    if(i===11){
      projected=(Date.now()-before)*selected.length/12;
      console.log('Projected seconds',Math.round(projected/1000));
      assert(projected<=45*60000);
    }
    if(i%50===49)console.log('Scored',i+1);
  }
}finally{
  if(engine.child.exitCode===null&&engine.child.signalCode===null){
    const ended=once(engine.child,'exit');engine.close();await ended;
  }
}
const result=summarize(rows);
assert.deepEqual(Object.values(result).map(g=>g.all.n),[95,40,130]);
assert.equal(result.ordinary.taken.n,67);assert.equal(result.decisive.taken.n,26);
const [bytes,proof]=pack(rows);
assert(bytes.length<=16*2**20);
await writeFile(out+'/deeper.json.gz',bytes,{flag:'wx'});
await save('results',result);
await locked(code,revision);
const record={stage,revision,code,command:'node '+study+'/study.mjs '+stage+' '+revision,
  role:'exposed test offer stability',receipt:hash(json(receipt)),provenance,proof,
  result:hash(json(result)),seed:null,enginePath,config,identity,calls,hits,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,projected,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
await save('run',record);
console.log(out,record.result,record.durationMs);
