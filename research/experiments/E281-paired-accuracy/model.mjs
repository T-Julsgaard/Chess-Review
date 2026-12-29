import assert from 'node:assert/strict';
import {expectedPoints,publicMoveQuality} from '../../../lib/public-scoring.js';

export const baseline={alpha:0.21367705872097242,beta:21.42704255760559};
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const sigmoid=x=>1/(1+Math.exp(-x));
const chance=(score,alpha)=>expectedPoints(score,{slopePerPawn:alpha});
const delta=(r,a)=>chance(r.played,a)-chance(r.foil,a);
const asModel=({alpha,beta})=>({outcome:{slopePerPawn:alpha},choice:{temperature:beta}});
export function quality(row,params) {
  return publicMoveQuality(row.best,row.played,asModel(params),{top:row.top}).quality;
}

// Stable fractional Bernoulli loss in logit space, including extreme CP.
export function nll(z,y) {
  return Math.max(z,0)-y*z+Math.log1p(Math.exp(-Math.abs(z)));
}
export function fitScalar(rows,lo,hi) {
  assert(rows.length && rows.every(([x,y])=>Number.isFinite(x)&&y>=0&&y<=1));
  const derivative=b=>mean(rows.map(([x,y])=>x*(sigmoid(b*x)-y)));
  if(derivative(lo)>=0) return {value:lo,boundary:true};
  if(derivative(hi)<=0) return {value:hi,boundary:true};
  for(let i=0;i<70;i++){
    const mid=(lo+hi)/2;
    if(derivative(mid)<0) lo=mid;
    else hi=mid;
  }
  return {value:(lo+hi)/2,boundary:false};
}
export function fit(rows) {
  assert(rows.every(r=>r.split==='train'));
  const roots=rows.filter(r=>r.cp);
  const a=fitScalar(roots.map(r=>[r.best.cp/100,r.y]),.001,2);
  const b=fitScalar(rows.map(r=>[delta(r,a.value),1]),.01,100);
  const constant=mean(roots.map(r=>r.y));
  assert(constant>0&&constant<1);
  return {alpha:a.value,beta:b.value,boundary:a.boundary||b.boundary,constant,
    games:rows.length,roots:roots.length};
}

export function interval(gains) {
  let seed=281;
  const n=gains.length, means=new Float64Array(10000);
  for(let i=0;i<means.length;i++){
    let sum=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=gains[Math.floor(seed*n/4294967296)];
    }
    means[i]=sum/n;
  }
  means.sort();
  return [means[62],means[9937]];
}

export function metric(rows,params,task,test) {
  const outcome=task==='outcome';
  const sample=rows.filter(r=>!outcome||r.cp);
  const prediction=(r,m)=>outcome ? m.alpha*r.best.cp/100 : m.beta*delta(r,m.alpha);
  const predictions=sample.map(r=>{
    const b=prediction(r,baseline), c=prediction(r,params), y=outcome?r.y:1;
    return {base:nll(b,y),candidate:nll(c,y),gain:nll(b,y)-nll(c,y),
      ablation:nll(prediction(r,{...baseline,alpha:params.alpha}),y),
      simple:nll(outcome?Math.log(params.constant/(1-params.constant)):0,y),
      baseBrier:(sigmoid(b)-y)**2,candidateBrier:(sigmoid(c)-y)**2};
  });
  const result={n:sample.length};
  for(const key of Object.keys(predictions[0]))result[key]=mean(predictions.map(p=>p[key]));
  if(test){
    const groups=new Map();
    for(const [i,r] of sample.entries()) for(const label of r.groups) {
      if(!groups.has(label)) groups.set(label,[]);
      groups.get(label).push(predictions[i].gain);
    }
    result.groups=Object.fromEntries([...groups].sort().map(([name,gains])=>
      [name,{n:gains.length,gain:mean(gains),status:gains.length<50?'sparse':mean(gains)<-.02?'fail':'pass'}]));
    result.ci=interval(predictions.map(r=>r.gain));
  }
  return result;
}

export function assess(rows) {
  const params=fit(rows.filter(r=>r.split==='train'));
  const validation=rows.filter(r=>r.split==='validation'),test=rows.filter(r=>r.split==='test');
  const metrics={};
  for(const task of ['outcome','choice']){
    const v=metric(validation,params,task,false),t=metric(test,params,task,true);
    const gates={interior:!params.boundary,development:v.gain>0,practical:t.gain>=(task==='outcome'?.01:.02),
      interval:t.ci[0]>0,brier:t.candidateBrier<=t.baseBrier,control:t.candidate<t.simple,
      groups:Object.values(t.groups).every(g=>g.status!=='fail')};
    metrics[task]={validation:v,test:t,gates,passed:Object.values(gates).every(Boolean)};
  }
  const score=m=>mean(test.map(r=>quality(r,m)));
  const brier=m=>mean(test.map(r=>(chance(r.best,m.alpha)-r.y)**2));
  return {params,...metrics,passed:metrics.outcome.passed&&metrics.choice.passed,
    diagnostic:{allRootBrier:[brier(baseline),brier(params)],meanMoveQuality:[score(baseline),score(params)],
      averageAbsoluteShift:mean(test.map(r=>Math.abs(quality(r,params)-quality(r,baseline)))),
      mates:test.filter(r=>r.best.mate!=null).length,top:test.filter(r=>r.top).length}};
}
