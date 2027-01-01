import assert from 'node:assert/strict';
import {work} from '../E331-verification-cost/metrics.mjs';
import {compare} from '../E333-fresh-verification/metrics.mjs';
import {summarize,crossCheck} from '../E343-deeper-awards/summary.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {decode} from '../E282-rating-models/compact.mjs';

export const budgets=[200000,1000000];
export const enginePath='engine/stockfish-19-lite-single.js';
export const queryKey=(history,restricted,value)=>digest([history,restricted,{kind:'nodes',value}]);

export function checkProof(p,key){
  assert.equal(p.key,key);
  assert.match(p.pv,/^[a-f0-9]{64}$/);
  assert(Number.isSafeInteger(p.nodes)&&p.nodes>0&&Number.isSafeInteger(p.depth)&&p.depth>0);
  assert.equal(typeof p.recovered,'boolean');
  const {score,bestmove}=decode(p.packed);
  assert.match(bestmove,/^[a-h][1-8][a-h][1-8][qrbn]?$/);
  if(score.mate==null||score.wdl){
    assert.equal(score.wdl.length,3);
    assert(score.wdl.every(n=>Number.isSafeInteger(n)&&n>=0));
    assert.equal(score.wdl.reduce((s,n)=>s+n),1000);
  }
  return p;
}

export function inherited(modern,legacy,history,restricted,value){
  assert(budgets.includes(value));
  const key=queryKey(history,restricted,value);
  const old=legacy.get(value)?.get(digest([history,restricted]));
  const previous=modern.get(key);
  if(old&&previous)assert.deepEqual({...old,key},previous);
  const proof=previous??(old?{...old,key}:null);
  if(!proof)return null;
  if(restricted)assert(!proof.recovered&&proof.packed[0]===restricted);
  return checkProof(proof,key);
}

export function preliminary(rows,games,baseline){
  // The earlier estimator uses floor(index/3) for one focal player.
  // Leave this unchanged for every transition and paired interval.
  const dense=rows.map(({index,proof,...r},i)=>{
    assert(Number.isSafeInteger(index)&&index>=0&&index%3===0&&index/3<games);
    return {...r,index:index/3,proof:proof.map(p=>({...p,key:i+'-'+p.key}))};
  });
  const result=compare(rows,3*games,baseline);
  // Only game-level work uses dense first-game ordinals. Reprice every
  // occurrence, including repeated identical histories, as in E333.
  for(const policy of Object.keys(result.cost)){
    const cost=work(dense,policy,games,baseline);
    assert.equal(cost.requested,result.cost[policy].requested);
    result.cost[policy]=cost;
    result.correctedCost[policy]=work(dense.filter(r=>r.voluntary),policy,games,baseline);
    if(policy==='original')continue;
    const c=result.checks[policy];
    c.gates.share=cost.share<=.05;
    c.gates.tail=cost.targets.p99<=2;
    c.pass=Object.values(c.gates).every(Boolean);
  }
  result.primary.pass=result.checks.wide.pass&&result.primary.all.lower>0&&result.primary.under.lower>0;
  return result;
}

export function completed(rows,pre){
  const final=summarize(rows);
  final.role='D026 July first games, binary Brilliant disagreement with 1M proxy';
  crossCheck(final.groups,pre);
  assert.equal(final.groups.all.people,final.groups.all.games);
  return {final,pass:pre.primary.pass&&final.pass};
}
