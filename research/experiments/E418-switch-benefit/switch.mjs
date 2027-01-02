import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {apply,train,models} from '../E414-single-player-rank/scale.mjs';
import {band} from '../E415-direction-costs/direction.mjs';
import {solve,predict} from './weighted.mjs';

export const objectives=['natural','protected'];
const folds=[0,1,2,3,4];

export function opportunity({B,H},R){
  return display(H)<Math.min(display(B),display(R));
}

export function columns({x,timing,B,H},R,key){
  const hinge=v=>[1000,1400,1800].map(t=>Math.max(0,v-t));
  const tail=[R,display(R),R-B,R-H,display(R)-display(H),...hinge(R),...hinge(H)];
  const v=key==='pace'?x.concat(timing,tail):x.concat(tail);
  assert(v.every(Number.isFinite));
  return v;
}

export function example(r,key,objective,n,counts){
  const R=r[key],d=display(R)-display(r.H),y=r.y;
  assert(opportunity(r,R)&&d>0&&counts[band(y)]>0);
  const fraction=(Math.abs(display(R)-y)-Math.abs(display(r.H)-y))/d;
  assert(Math.abs(fraction)<=1);
  const adjusted=objective==='protected';
  const weight=d*(adjusted ? .5+n/(12*counts[band(y)]) : 1);
  const target=fraction-Number(adjusted&&display(R)<=y);
  return {weight,target,x:columns(r,R,key)};
}

export function learn(training){
  const supported=training.filter(r=>r.timing);
  const counts=each(bands,b=>supported.filter(r=>band(r.y)===b).length);
  assert(bands.every(b=>counts[b]>0));
  const sizes={};
  const fits=each(models,key=>{
    const candidates=supported.filter(r=>opportunity(r,r[key]));
    sizes[key]=candidates.length;
    return each(objectives,objective=>{
      const coll=candidates.map(r=>example(r,key,objective,supported.length,counts));
      return solve(coll,coll[0].x.length);
    });
  });
  return {fits,summary:{counts,sizes,models:digest(fits)}};
}

export function decisions(r,fits){
  return each(models,key=>{
    const R=r[key],source=r.timing?key:'plain';
    if(!r.timing)assert.equal(r.plain,r.pace);
    if(!opportunity(r,R))return {natural:null,protected:null};
    const values=columns(r,R,source);
    return each(objectives,o=>predict(fits[source][o],values));
  });
}

export function nested(data,prior,d=190){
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
    const held=test.map(r=>decisions(r,fits));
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
  return {compact,proof};
}
