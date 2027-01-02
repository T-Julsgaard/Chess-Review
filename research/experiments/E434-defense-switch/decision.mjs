import assert from 'node:assert/strict';
import {each} from '../E386-order-scale/order.mjs';
import {eligible,digest} from '../E404-pace-risk/risk.mjs';
import {train,apply} from '../E414-single-player-rank/scale.mjs';
import {learn,decisions} from '../E418-switch-benefit/switch.mjs';
import {supported} from '../E432-material-defense/compare.mjs';

export const models=['exposure','material'];
const folds=[0,1,2,3,4];

export function added(r,model){
  assert(models.includes(model));
  if(!eligible(r))return model==='material'?[0,0,0,0]:[0,0,0];
  const {opportunities:n,games,material}=r.def;
  assert([n,games,material].every(Number.isSafeInteger));
  assert(n>=0&&games>=0&&games<=3&&games<=n&&material>=0&&material<=n);
  assert.equal(games>0,n>0);
  const ok=supported(r,3);
  const common=[Math.log1p(n),games,Number(ok)];
  if(model==='material')common.push(ok?material/n:0);
  return common;
}

function extra(r,model){
  return {...r,x:r.x.concat(added(r,model))};
}

export function extended(data,prior,d=190){
  const cache=new Map(),output=each(models,()=>new Map()),seen=new Map();
  const members=folds.map(k=>data.filter(r=>r.fold===k));
  assert.equal(new Set(data.map(r=>r.i)).size,data.length);
  for(const r of data){
    assert(folds.includes(r.fold));
    if(seen.has(r.cell))assert.equal(seen.get(r.cell),r.fold);
    seen.set(r.cell,r.fold);
    if(eligible(r))assert(r.def);
  }
  const proof=folds.map(k=>{
    const training=[],inner=[];
    for(const j of folds){
      if(j===k)continue;
      const used=folds.filter(i=>i!==k&&i!==j),id=used.join('/');
      if(!cache.has(id)){
        const pool=data.filter(r=>used.includes(r.fold));
        cache.set(id,train(pool,d));
      }
      const {bundle,proof}=cache.get(id);
      const scores=apply(bundle,members[j]);
      inner.push({j,used,fit:proof.hash,held:digest(scores)});
      for(const [t,r] of members[j].entries()){
        assert.equal(scores[t].i,r.i);
        training.push({...r,plain:scores[t].plain.score,pace:scores[t].pace.score});
      }
    }
    assert.deepEqual(inner,prior[k].inner);
    assert(training.every(r=>r.fold!==k));
    assert.equal(training.length+members[k].length,data.length);
    const results=each(models,model=>{
      const {fits,summary}=learn(training.map(r=>extra(r,model)));
      assert.deepEqual(summary.counts,prior[k].counts);
      assert.deepEqual(summary.sizes,prior[k].sizes);
      const held=members[k].map(r=>decisions(extra(r,model),fits));
      const copy=JSON.parse(JSON.stringify(fits));
      assert.deepEqual(members[k].map(({x,B,H,timing,plain,pace,def})=>
        decisions(extra({x,B,H,timing,plain,pace,def},model),copy)),held);
      for(const [j,r] of members[k].entries())output[model].set(r.i,held[j]);
      return {...summary,held:digest(held)};
    });
    return {k,inner,results};
  });
  assert.equal(cache.size,10);
  const held=each(models,model=>{
    assert.equal(output[model].size,data.length);
    return data.map(({i,B,H,y,fold,plain,pace})=>({B,H,y,fold,plain,pace,decision:output[model].get(i)}));
  });
  return {held,proof};
}
