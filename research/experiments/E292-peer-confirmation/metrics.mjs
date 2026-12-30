import assert from 'node:assert/strict';
import {mean} from '../E282-rating-models/metrics.mjs';
import {flag} from '../E288-performance-tails/measure.mjs';
import {pool,local} from '../E291-error-direction/context.mjs';
import {lookup} from '../E290-beginner-peers/peers.mjs';

export const option={length:.65,legal:.5,amount:.5};
export function estimator(rows,e){
  const peers=pool(rows,e,null);
  const control=lookup({original:peers.filter(r=>r.old).length,
    rows:peers.map(r=>({rating:r.rating,[e]:r.quality}))},e);
  const score=local(peers,[option]);
  return (rating,stats,quality)=>{
    const origin=control(rating,quality).expanded;
    const [base,next]=score(rating,stats,quality);
    for(const k of ['rank','crps','effective'])assert(Math.abs(origin[k]-base[k])<1e-8);
    if(rating>=1000)assert(base.rank===next.rank&&base.crps===next.crps&&base.effective===next.effective);
    for(const x of [base,next])assert(x.crps>=0&&Number.isFinite(x.crps)&&x.rank>=0&&x.rank<=1);
    return {base,next};
  };
}
export function interval(groups){
  assert(groups.length===2&&groups.every(a=>a.length&&a.every(Number.isFinite)));
  const samples=new Float64Array(20000),n=groups[0].length+groups[1].length;
  let seed=292;
  for(let i=0;i<samples.length;i++){
    let sum=0;
    for(const group of groups)for(let j=0;j<group.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=group[Math.floor(seed/4294967296*group.length)];
    }
    samples[i]=sum/n;
  }
  samples.sort();
  const k=Math.floor(samples.length*.025/2);
  return {lower:samples[k],upper:samples[samples.length-1-k]};
}
function summary(a){
  function describe(k){
    const v=a.map(r=>r[k]);
    const high=v.filter(x=>flag(x.rank)===1).length,low=v.filter(x=>flag(x.rank)===-1).length;
    return {crps:mean(v.map(r=>r.crps)),top:high/v.length,bottom:low/v.length,
      error:Math.abs(high/v.length-.2)+Math.abs(low/v.length-.2),
      effective:mean(v.map(x=>x.effective)),minimum:Math.min(...v.map(x=>x.effective))};
  }
  const base=describe('base'),next=describe('next');
  return {games:a.length,base,next,gain:base.crps-next.crps,relative:1-next.crps/base.crps,
    switched:mean(a.map(r=>Number(flag(r.base.rank)!==flag(r.next.rank)))),
    meanRankChange:mean(a.map(r=>Math.abs(r.base.rank-r.next.rank)))};
}
export function evaluate(rows,quotas){
  assert.equal(new Set(rows.map(r=>r.game)).size,rows.length);
  const groups=['below','lower'].map(k=>rows.filter(r=>r.band===k));
  assert.equal(groups[0].length,quotas.below);assert.equal(groups[1].length,quotas.lower);
  assert.equal(quotas.below+quotas.lower,rows.length);
  const ci=interval(groups.map(a=>a.map(r=>r.base.crps-r.next.crps)));
  const all=summary(rows),[below,lower]=groups.map(summary);
  const checks={primary:all.relative>=.01&&ci.lower>0,support:all.next.minimum>=30,
    count:Math.min(below.games,lower.games)>=200,belowScore:below.gain>=0,lowerScore:lower.gain>=0,
    belowTails:below.next.error<=below.base.error+1e-12,lowerTails:lower.next.error<=lower.base.error+1e-12};
  return {all,below,lower,ci,checks,pass:Object.values(checks).every(Boolean)};
}
