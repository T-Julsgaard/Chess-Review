import assert from 'node:assert/strict';
import {cuts} from '../E296-protect-strength/metrics.mjs';
import {avg} from './model.mjs';
const count=(a,f)=>a.filter(f).length;
const err=(x,k)=>Math.abs(x[k]-x.target);
const scoreKeys=['always','score3','score6'];
const groups=['general','below','lower','midLow','midHigh','upper','pooled'];

export function interval(d){
  assert(d.length>0&&d.every(Number.isFinite));
  const draws=new Float64Array(20000);
  let seed=297;
  for(let i=0;i<draws.length;i++){
    let sum=0;
    for(let j=0;j<d.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=d[Math.floor(seed/4294967296*d.length)];
    }
    draws[i]=sum/d.length;
  }
  draws.sort();
  const k=Math.floor(draws.length*.0125);
  return {players:d.length,gain:avg(d,x=>x),lower:draws[k],upper:draws[draws.length-1-k]};
}

export function concordance(a,key){
  const pos=a.filter(x=>x.base-x.target>=100),neg=a.filter(x=>x.base<=x.target);
  const pairs=pos.length*neg.length;
  let points=0;
  for(const x of pos)for(const y of neg)points+=x[key]===y[key]?.5:Number(x[key]>y[key]);
  return {over:pos.length,alreadyLow:neg.length,auc:pairs?points/pairs:null};
}

export function assess(a,key,t){
  const rows=a.map(x=>({rating:x.target,base:x.base,next:key==='always'||x[key]>=t?x.base-75:x.base}));
  const c=cuts(rows,'base','next');
  const gain=avg(rows,x=>Math.abs(x.base-x.rating)-Math.abs(x.next-x.rating));
  assert.equal(c.cuts,key==='always'?a.length:count(a,x=>x[key]>=t));
  return {...c,gain};
}
const variants=scoreKeys.flatMap(k=>k==='always'?[[k,0]]:[.8,.9,.95].map(t=>[k,t]));
const describe=a=>{
  if(!a.length)return {n:0};
  const out={n:a.length};
  for(const k of ['first','base','six','direct3','direct6']){
    out[k]={mae:avg(a,x=>err(x,k)),bias:avg(a,x=>x[k]-x.target),large:count(a,x=>err(x,k)>=300)};
  }
  out.gain=out.base.mae-out.six.mae;
  out.helped=count(a,x=>err(x,'base')>err(x,'six'));
  out.worse=count(a,x=>err(x,'base')<err(x,'six'));
  out.loweredLow=count(a,x=>x.base<=x.target&&x.six<x.base);
  out.auc3=concordance(a,'score3');out.auc6=concordance(a,'score6');
  out.actions=Object.fromEntries(variants.map(([k,t])=>[k+'@'+t,assess(a,k,t)]));
  return out;
};
export function report(rows){
  const parts=Object.fromEntries(groups.map(k=>[k,rows.filter(r=>k==='pooled'||(k==='general'?r.general:r.start===k))]));
  const slices=Object.fromEntries(groups.map(k=>[k,describe(parts[k])]));
  const general=parts.general,below=parts.below;
  const ci=interval(general.map(x=>err(x,'base')-err(x,'six')));
  assert(Math.abs(ci.gain-slices.general.gain)<1e-8);
  const enough=general.length>=1000&&below.length>=75;
  const failures=[];
  if(ci.gain<10||ci.lower<=0)failures.push('general gain');
  for(const k of groups.slice(1,-1))if(slices[k].gain< -5)failures.push(k);
  const status=!enough||groups.some(k=>!slices[k].n)?'unresolved':failures.length?'fail':'pass';
  const actions={};
  for(const key of Object.keys(slices.pooled.actions)){
    const why=[];
    const all=slices.pooled.actions[key];
    if(all.harmful)why.push('harm');
    if(all.cuts<30)why.push('coverage');
    if(slices.general.actions[key].gain<=0)why.push('general');
    if((slices.below.actions?.[key].gain??0)<20)why.push('beginner');
    for(const k of ['lower','midLow','midHigh']){
      if(!slices[k].n||slices[k].actions[key].gain< -5)why.push(k);
    }
    actions[key]={status:!enough?'unresolved':why.length?'fail':'pass',failures:why};
  }
  return {slices,ci,status,failures,actions};
}
