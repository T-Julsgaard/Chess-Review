import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {begin,prepared,study,pack,engines} from './base.mjs';
import {evaluate as direct} from './direct.mjs';
import {evaluate as context,local,pool} from './context.mjs';

const {save,finish}=await begin('followup',['direct.mjs','context.mjs','supplement.md','results.json',
  'study.json','direction.mjs','folds.mjs','prepare.json'].map(k=>study+'/'+k)
  .concat(['research/experiments/E282-rating-models/peers.mjs','research/experiments/E290-beginner-peers/peers.mjs',
    'research/experiments/E288-performance-tails/measure.mjs']));
const {rows,receipt,meta}=await prepared();
const baseline=await read(study+'/results.json');
assert.equal((await read(study+'/study.json')).result,hash(json(baseline)));
const results={},alternatives={},timing={};
function measure(e,settings){
  const peers=pool(rows,e,null),indexStart=performance.now(),score=local(peers,settings);
  const init=performance.now()-indexStart;
  const query=r=>score(r.y,r[e].stats,r[e].quality).at(-1).rank;
  const a=rows.filter(r=>r.role==='validation'&&r.y<1000);
  for(const r of a)query(r);
  const times=[];
  for(const r of a){
    const t=performance.now(),rank=query(r);
    times.push(performance.now()-t);
    assert(Number.isFinite(rank));
  }
  times.sort((a,b)=>a-b);
  return {init,n:times.length,median:times[Math.floor(times.length/2)],p95:times[Math.ceil(.95*times.length)-1]};
}
for(const e of engines){
  const moves=direct(rows,e),peers=context(rows,e);
  assert.deepEqual(moves.base,baseline[e].moves.base);
  for(const k of ['below','lower','all','validation']){
    assert(Math.abs(peers.base[k].crps-baseline[e].peers.alternatives[0][k].crps)<1e-10);
  }
  alternatives[e]=moves.alternatives;
  const short=x=>x&&{settings:x.settings,pass:x.pass,gain:x.gain};
  results[e]={moves:{base:moves.base,best:short(moves.alternatives[0]),
    protected:short(moves.alternatives.find(x=>x.guard&&x.gain.beginner>0))??null,
    passed:moves.alternatives.filter(x=>x.pass).length},peers};
  timing[e]={control:measure(e,[]),conditional:measure(e,[{length:.65,legal:.5,amount:.5}])};
  console.log(e,'passed',results[e].moves.passed,peers.alternatives.filter(x=>x.pass).length);
}
const [gz,inventory]=pack(alternatives);
await save('alternatives.json.gz',gz);
await save('results.json',json(results));
await save('timing.json',json(timing));
await finish(receipt,{source:meta.result,alternatives:inventory,result:hash(json(results)),timing:hash(json(timing))});
