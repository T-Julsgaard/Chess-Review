import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {begin,prepared,study,pack,engines} from './base.mjs';
import {evaluate as direction,infer,features,correct} from './direction.mjs';
import {evaluate as balanceStudy,pool,balance} from './balance.mjs';

const {save,finish}=await begin('study',['direction.mjs','balance.mjs','folds.mjs','prepare.json']
  .map(k=>study+'/'+k).concat(['research/experiments/E282-rating-models/peers.mjs',
    'research/experiments/E290-beginner-peers/peers.mjs','research/experiments/E288-performance-tails/measure.mjs']));
const {rows,receipt,meta}=await prepared();
assert.equal(rows.length,8100);
const results={},alternatives={},timing={};
function measure(a,f){
  let sum=0;
  for(let i=0;i<50;i++)sum+=f(a[i%a.length]);
  const times=[];
  for(const x of a){
    const t=performance.now();
    sum+=f(x);
    times.push(performance.now()-t);
  }
  assert(Number.isFinite(sum));
  times.sort((a,b)=>a-b);
  return {n:a.length,median:times[Math.floor(times.length/2)],p95:times[Math.ceil(.95*times.length)-1]};
}
function benchmark(e,models){
  const validation=[...Map.groupBy(rows.filter(r=>r.role==='validation'),r=>r.game).values()];
  const opt={threshold:10,scale:2,raise:1,limit:1550};
  const peers=pool(rows,e,null),setting={mode:'conditional',width:100,gap:30,amount:1};
  const targets=rows.filter(r=>r.role==='validation'&&r.y<1000);
  const out={};
  for(const k of ['treePlus','smoothPlus']){
    out[k]=measure(validation,g=>g.reduce((s,r)=>s+correct(r[e],infer(models[k],features(r,e)),opt).value,0));
    out[k].compressedBytes=pack(models[k])[0].length;
  }
  out.peerBoth=measure(targets,r=>balance(peers,r.y,[setting])(r[e].quality)[1].rank);
  out.peerControl=measure(targets,r=>balance(peers,r.y,[])(r[e].quality)[0].rank);
  return out;
}
for(const e of engines){
  const {models,alternatives:grid,...moves}=direction(rows,e);
  alternatives[e]=grid;
  console.log(e,'corrections',moves.overview.count,'passed',moves.overview.passed);
  const peers=balanceStudy(rows,e);
  console.log(e,'peer variants',peers.alternatives.length-1,'passed',peers.passed);
  results[e]={moves,peers};
  timing[e]=benchmark(e,models);
}
const [gz,inventory]=pack(alternatives);
await save('alternatives.json.gz',gz);
await save('results.json',json(results));
await save('timing.json',json(timing));
await finish(receipt,{source:meta.result,alternatives:inventory,result:hash(json(results)),timing:hash(json(timing))});
