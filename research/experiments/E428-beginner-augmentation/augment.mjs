import assert from 'node:assert/strict';
import {each,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {predict} from '../E413-rank-pace/ridge.mjs';
import {apply,knots,models} from '../E414-single-player-rank/scale.mjs';
import {solve} from '../E418-switch-benefit/weighted.mjs';
import {learn,decisions} from '../E418-switch-benefit/switch.mjs';

export const arms=['original','fixed','expanded','reweighted'];
const folds=[0,1,2,3,4];
const strata=['below','lower','other'];
const group=r=>r.start<800?'below':r.start<1000?'lower':'other';
const total=(a,f)=>a.reduce((s,x)=>s+f(x),0);

export function percentile(reference){
  assert(reference.length&&reference.every(Number.isFinite));
  const order=reference.slice().sort((a,b)=>a-b);
  function position(y,right){
    let lo=0,hi=order.length;
    while(lo<hi){
      const k=(lo+hi)>>>1;
      if(order[k]<y||(right&&order[k]===y))lo=k+1;
      else hi=k;
    }
    return lo;
  }
  return y=>(position(y,false)+position(y,true))/(2*order.length);
}

export function design(pool,arm){
  assert(arms.includes(arm));
  const supported=pool.filter(r=>r.timing);
  const base=supported.filter(r=>!r.extra);
  const target=percentile(base.map(r=>r.y));
  const counts=each(strata,b=>{
    const n=base.filter(r=>group(r)===b).length;
    const all=supported.filter(r=>group(r)===b).length;
    assert(n>0&&all>=n);
    return {n,all};
  });
  const selected=['expanded','fixed'].includes(arm)?supported:base;
  const rows=selected.map(r=>{
    const b=group(r),{n,all}=counts[b];
    const weight=arm==='fixed'?n/all:arm==='reweighted'?all/n:1;
    return {x:r.x.concat(r.timing),target:target(r.y),weight,b};
  });
  for(const b of strata){
    const mass=total(rows,r=>r.b===b?r.weight:0);
    near(mass,['original','fixed'].includes(arm)?counts[b].n:counts[b].all);
  }
  return {rows,counts,base};
}

export function crossfit(data,arm,d=190){
  const general=data.filter(r=>!r.extra);
  const seen=new Map(),layers=new Map(),bundles=new Map(),out=new Map();
  const members=folds.map(k=>general.filter(r=>r.fold===k));
  assert.equal(new Set(data.map(r=>r.i)).size,data.length);
  for(const r of data){
    assert(folds.includes(r.fold));
    if(seen.has(r.cell))assert.equal(seen.get(r.cell),r.fold);
    seen.set(r.cell,r.fold);
  }
  function layer(ids){
    const key=ids.join(',');
    if(layers.has(key))return layers.get(key);
    const pool=data.filter(r=>ids.includes(r.fold));
    const {rows,base,counts}=design(pool,arm);
    const fit=each(models,k=>solve(rows,k==='plain'?d:d+12));
    const entry={base,fit,proof:{ids,counts,reference:digest(base.map(r=>[r.i,r.B])),
      plain:digest(fit.plain),pace:digest(fit.pace)}};
    layers.set(key,entry);
    return entry;
  }
  function bundle(ids){
    const key=ids.join(',');
    if(bundles.has(key))return bundles.get(key);
    const {fit,base,proof}=layer(ids);
    const byId=new Map(),inner=[];
    for(const j of ids){
      const used=ids.filter(k=>j!==k);
      const subset=layer(used);
      const test=base.filter(r=>r.fold===j);
      for(const r of test){
        assert(!used.includes(r.fold));
        const values=each(models,k=>predict(subset.fit[k],k==='plain'?r.x:r.x.concat(r.timing)));
        byId.set(r.i,values);
      }
      inner.push({j,...subset.proof});
    }
    assert.equal(byId.size,base.length);
    const converted=each(models,k=>({ridge:fit[k],
      table:knots(base.map(r=>byId.get(r.i)[k]),base.map(r=>r.B))}));
    const entry={converted,proof:{...proof,inner,hash:digest(converted)}};
    bundles.set(key,entry);
    return entry;
  }
  function assigned(ids,j){
    assert(!ids.includes(j));
    const {converted,proof}=bundle(ids);
    const predictions=apply(converted,members[j]);
    const rows=members[j].map((r,index)=>{
      const p=predictions[index];
      assert.equal(r.i,p.i);
      return {...r,plain:p.plain.score,pace:p.pace.score};
    });
    return {rows,proof:{j,...proof,predictions:digest(predictions)}};
  }
  const proof=folds.map(k=>{
    const used=folds.filter(i=>i!==k);
    const held=assigned(used,k);
    const training=[],inner=[];
    for(const j of used){
      const group=assigned(used.filter(i=>i!==j),j);
      training.push(...group.rows);inner.push(group.proof);
    }
    assert(training.every(r=>!r.extra&&r.fold!==k));
    assert.equal(training.length+held.rows.length,general.length);
    const {fits,summary}=learn(training);
    const scores=held.rows.map(r=>decisions(r,fits));
    const copy=JSON.parse(JSON.stringify(fits));
    assert.deepEqual(scores,held.rows.map(({x,timing,B,H,plain,pace})=>
      decisions({x,timing,B,H,plain,pace},copy)));
    const compact=held.rows.map(({i,B,H,y,fold,plain,pace},j)=>{
      const row={B,H,y,fold,plain,pace,decision:scores[j]};
      out.set(i,row);
      return {i,plain,pace,decision:row.decision};
    });
    return {k,rank:held.proof,inner,switch:summary,predicted:digest(compact)};
  });
  assert.equal(layers.size,25);assert.equal(bundles.size,15);
  assert.equal(out.size,general.length);
  return {proof,compact:general.map(r=>out.get(r.i))};
}
