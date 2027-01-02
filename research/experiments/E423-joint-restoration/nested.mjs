import assert from 'node:assert/strict';
import {each} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {apply,train,models} from '../E414-single-player-rank/scale.mjs';
import {decisions,learn,objectives} from '../E418-switch-benefit/switch.mjs';
import {riskFits,predict} from '../E421-underestimate-risk/nested.mjs';
import {fitLifts,lift} from './lift.mjs';

const folds=[0,1,2,3,4];

// Preserve the E418 training order and proof so both analyses can be
// checked against exactly the same rank inputs at every nesting level.
export function nested(data,prior,d=190){
  const restored=new Map(),layers=[];
  const risks=new Map(),evidence=[];
  const bundles=new Map(),proof=[],out=new Map();
  const members=folds.map(k=>data.filter(r=>r.fold===k));
  assert.equal(new Set(data.map(r=>r.i)).size,data.length);
  assert(members.every(m=>m.length)&&members.flat().length===data.length);
  const membership=new Map();
  for(const r of data){
    if(membership.has(r.cell))assert.equal(membership.get(r.cell),r.fold);
    membership.set(r.cell,r.fold);
  }
  for(const k of folds){
    const training=[],inner=[];
    for(const j of folds){
      if(j===k)continue;
      const used=folds.filter(f=>f!==k&&f!==j),id=used.join('/');
      if(!bundles.has(id)){
        const pool=data.filter(r=>used.includes(r.fold));
        const learned=train(pool,d);
        assert(learned.proof.inner.every(f=>used.includes(f.k)));
        bundles.set(id,learned);
      }
      const {bundle,proof:priorFit}=bundles.get(id);
      const scores=apply(bundle,members[j]);
      inner.push({j,used,fit:priorFit.hash,held:digest(scores)});
      for(const [t,r] of members[j].entries()){
        const v=scores[t];
        assert.equal(v.i,r.i);
        training.push({...r,plain:v.plain.score,pace:v.pace.score});
      }
    }
    const test=members[k];
    assert.equal(training.length+test.length,data.length);
    assert(training.every(r=>r.fold!==k));
    const {fits,summary}=learn(training);
    const trained=riskFits(training);
    const p=test.map(r=>predict(r,trained));
    const copy=JSON.parse(JSON.stringify(trained));
    assert.deepEqual(p,test.map(({B,H,x,timing,plain,pace})=>predict({B,H,x,timing,plain,pace},copy)));
    for(const [i,r] of test.entries())risks.set(r.i,p[i]);
    const stats=each(models,key=>each(objectives,o=>{
      const {iter,residual,n,events}=trained[key][o];
      return {iter,residual,n,events};
    }));
    evidence.push({k,model:digest(trained),predictions:digest(p),stats});
    const held=test.map(r=>decisions(r,fits));
    const joint=fitLifts(training),rest=test.map((r,j)=>lift(r,held[j],joint));
    const jointCopy=JSON.parse(JSON.stringify(joint));
    const isolated=test.map(({B,H,x,timing,plain,pace})=>({B,H,x,timing,plain,pace})).reverse();
    assert.deepEqual(rest,isolated.map((r,j)=>lift(r,held[test.length-1-j],jointCopy)).reverse());
    layers.push({k,model:digest(joint),predictions:digest(rest)});
    for(const [j,r] of test.entries())restored.set(r.i,rest[j]);
    const reverse=test.slice().reverse().map(r=>r.y);
    assert(reverse.some((y,i)=>test[i].y!==y));
    const replay=JSON.parse(JSON.stringify(fits));
    assert.deepEqual(test.map((r,i)=>decisions({...r,y:reverse[i]},replay)),held);
    for(const [i,r] of test.entries())out.set(r.i,held[i]);
    proof.push({k,inner,...summary,held:digest(held)});
  }
  assert.equal(bundles.size,10);
  const compact=data.map(({i,B,H,y,fold,plain,pace})=>({B,H,y,fold,plain,pace,
    decision:out.get(i)}));
  if(prior)assert.equal(digest(compact.map(({B,H,y,fold,plain,pace})=>({B,H,y,fold,plain,pace}))),prior);
  return {compact,proof,evidence,layers,lifts:data.map(r=>restored.get(r.i)),risks:data.map(r=>risks.get(r.i))};
}
