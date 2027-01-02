import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {train,apply,models} from '../E414-single-player-rank/scale.mjs';
import {band} from '../E415-direction-costs/direction.mjs';
import {opportunity,example,decisions,objectives} from '../E418-switch-benefit/switch.mjs';
import {solve} from '../E418-switch-benefit/weighted.mjs';
import {arms} from '../E428-beginner-augmentation/augment.mjs';

const folds=[0,1,2,3,4],strata=['below','lower','other'];
const stratum=r=>r.start<800?'below':r.start<1000?'lower':'other';
const mass=rows=>rows.reduce((s,r)=>s+r.weight,0);

export function weights(training,key,objective){
  const supported=training.filter(r=>r.timing);
  const base=supported.filter(r=>!r.extra);
  const counts=each(bands,b=>base.filter(r=>band(r.y)===b).length);
  assert(bands.every(b=>counts[b]>0));
  const eligible=supported.filter(r=>opportunity(r,r[key]));
  const rows=eligible.map(r=>({...example(r,key,objective,base.length,counts),
    extra:r.extra,b:stratum(r),further:display(r[key])<=r.y}));
  const support=each(strata,b=>{
    const pool=rows.filter(r=>r.b===b);
    const general=pool.filter(r=>!r.extra),extra=pool.filter(r=>r.extra);
    assert(general.length>0&&(b==='other'?!extra.length:extra.length>0));
    const stats=a=>{
      const net=r=>r.target+Number(objective==='protected'&&r.further);
      return {n:a.length,better:a.filter(r=>net(r)>0).length,
        worse:a.filter(r=>net(r)<0).length,further:a.filter(r=>r.further).length};
    };
    return {G:mass(general),A:mass(pool),base:stats(general),extra:stats(extra)};
  });
  const samples=each(arms,arm=>{
    const augmented=['fixed','expanded'].includes(arm);
    const fixed=['original','fixed'].includes(arm);
    const sample=rows.filter(r=>augmented||!r.extra).map(({b,x,target,weight})=>{
      const {G,A}=support[b];
      const factor=arm==='fixed'?G/A:arm==='reweighted'?A/G:1;
      return {b,x,target,weight:weight*factor};
    });
    for(const b of strata){
      const expected=support[b][fixed?'G':'A'];
      near(mass(sample.filter(r=>r.b===b))/expected,1);
    }
    return sample;
  });
  return {samples,support};
}

export function fitSwitches(training){
  const sets=each(models,key=>each(objectives,o=>weights(training,key,o)));
  const support=each(models,k=>each(objectives,o=>sets[k][o].support));
  const fits=each(arms,arm=>each(models,key=>each(objectives,o=>{
    const sample=sets[key][o].samples[arm];
    return solve(sample,sample[0].x.length);
  })));
  return {support,fits};
}

export function nestedSwitches(data,d=190){
  const general=data.filter(r=>!r.extra);
  const members=folds.map(j=>data.filter(r=>r.fold===j));
  const bundles=new Map(),cells=new Map(),out=each(arms,()=>new Map());
  assert.equal(new Set(data.map(r=>r.i)).size,data.length);
  for(const r of data){
    assert(folds.includes(r.fold)&&Number.isFinite(r.start));
    assert(!r.extra||r.start<1000);
    if(cells.has(r.cell))assert.equal(cells.get(r.cell),r.fold);
    cells.set(r.cell,r.fold);
  }
  const proof=folds.map(k=>{
    const training=[],inner=[];
    for(const j of folds){
      if(j===k)continue;
      const used=folds.filter(i=>i!==k&&i!==j),id=used.join('/');
      if(!bundles.has(id)){
        const pool=general.filter(r=>used.includes(r.fold));
        const learned=train(pool,d);
        assert(learned.proof.inner.every(f=>used.includes(f.k)));
        bundles.set(id,learned);
      }
      const {bundle,proof:prior}=bundles.get(id);
      const scores=apply(bundle,members[j]);
      const reference=[];
      for(const [t,r] of members[j].entries()){
        const p=scores[t];
        assert.equal(p.i,r.i);
        if(!r.extra)reference.push(p);
        training.push({...r,plain:p.plain.score,pace:p.pace.score});
      }
      inner.push({j,used,fit:prior.hash,held:digest(reference),all:digest(scores)});
    }
    assert(training.every(r=>r.fold!==k));
    assert.equal(training.length+members[k].length,data.length);
    const {support,fits}=fitSwitches(training);
    const test=members[k].filter(r=>!r.extra);
    const checks=each(arms,arm=>{
      const model=fits[arm],copy=JSON.parse(JSON.stringify(model));
      const scores=test.map(r=>decisions(r,model));
      assert.deepEqual(scores,test.map(({x,timing,B,H,plain,pace})=>
        decisions({x,timing,B,H,plain,pace},copy)));
      for(const [j,r] of test.entries())out[arm].set(r.i,scores[j]);
      return {models:digest(model),held:digest(scores)};
    });
    return {k,inner,support,checks};
  });
  assert.equal(bundles.size,10);
  const held=each(arms,arm=>{
    assert.equal(out[arm].size,general.length);
    return general.map(({i,B,H,y,fold,plain,pace})=>({B,H,y,fold,plain,pace,decision:out[arm].get(i)}));
  });
  return {held,proof};
}
