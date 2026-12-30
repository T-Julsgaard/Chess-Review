import assert from 'node:assert/strict';
import {contextPeers,contextualRating} from '../../../lib/public-scoring.js';
import {evaluate,measures,fit} from '../E311-sf19-peers/model.mjs';
import {gradual} from '../E312-gradual-peers/model.mjs';
import {identify} from '../E302-zero-opportunity/metrics.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

export const candidates=['ten','five','after','fiveSoft','afterSoft'];
const pools=['ten','five','after','zero'];
export const methods=['shipped','wdl','accuracy','ending','smooth','reduced','zero',...candidates];
export function weight(b,t){
  assert(b>=0&&b<=1&&t>0);
  const x=Math.min(b/t,1);
  return x*x*(3-2*x);
}
export function soften(rating,raw){
  const d=raw-rating;
  return Math.abs(d)<=50?raw:rating+Math.sign(d)*(50+(Math.abs(d)-50)/2);
}
export function series(moves){
  const sum=Object.fromEntries(pools.map(k=>[k,{w:0,w2:0,loss:0}]));
  let active=false;
  return moves.map(m=>{
    const b=m.bestExpected;
    assert(m.eligible&&m.quality>=0&&m.quality<=100);
    const weights={ten:weight(b,.10),five:weight(b,.05),after:active?weight(b,.05):1,zero:Number(b>0)};
    active=(active&&b<.05)||(b>=.35&&m.played<=.10);
    const state={};
    for(const k of pools){
      const s=sum[k],w=weights[k];
      s.w+=w;s.w2+=w*w;s.loss+=w*(100-m.quality);
      state[k]=s.w?Math.max(0,100-s.loss/s.w):null;
      state[k+'Total']=s.w;
      state[k+'Effective']=s.w2?s.w*s.w/s.w2:0;
    }
    return state;
  });
}
export function qualities(moves){
  const q={...measures(moves),...gradual(moves),...series(moves).at(-1)};
  assert(pools.every(k=>Number.isFinite(q[k])));
  return q;
}
export function trainPeers(train){
  const models=fit(train);
  for(const k of ['smooth',...pools]){
    models[k]={bandwidth:200,peers:train.map(({rating,q})=>({rating,quality:q[k],weight:1}))};
  }
  return models;
}
const estimate=raw=>({raw,shown:display(raw)});
// Prefix queries share one Gaussian weighting per pool, in original peer order.
function lookup(rating,model){
  const {normalized:w,effectiveSides:n,supported}=contextPeers(rating,model);
  assert(supported);
  const values=model.peers.map(p=>p.quality);
  return q=>{
    assert(Number.isFinite(q));
    let p=0;
    for(let i=0;i<values.length;i++)if(values[i]<=q)p+=w[i]*(values[i]===q?.5:1);
    p=(p*n+.5)/(n+1);
    return rating+400/Math.log(10)*(Math.log(p)-Math.log1p(-p));
  };
}
function prefixes(moves,rating,models,row){
  const states=series(moves),keys=['ending',...pools];
  const queries=Object.fromEntries(keys.map(k=>[k,lookup(rating,models[k])]));
  for(const k of keys)assert.equal(queries[k](row.q[k]),row[k].raw);
  const counts={tested:0,zeroOpportunity:0,ending:0,zero:0,...Object.fromEntries(candidates.map(k=>[k,0]))};
  for(let i=10;i<moves.length;i++)if(moves[i].top){
    counts.tested++;
    if(!moves[i].bestExpected)counts.zeroOpportunity++;
    for(const k of keys){
      const quality=n=>k==='ending'?measures(moves.slice(0,n)).ending:states[n-1][k];
      const a=quality(i),b=quality(i+1);
      if(k!=='ending')assert(b>=a);
      if(a===b)continue;
      const before=queries[k](a),after=queries[k](b);
      if(display(after)<display(before))counts[k]++;
      if(['after','five'].includes(k)&&display(soften(rating,after))<display(soften(rating,before)))counts[k+'Soft']++;
    }
  }
  return counts;
}
function score(moves,rating,models,cal){
  const r=evaluate(moves,rating,models,cal);
  assert(['shipped','wdl','accuracy','ending'].every(k=>r[k].supported));
  Object.assign(r.q,gradual(moves),series(moves).at(-1));
  for(const k of ['smooth',...pools]){
    const pred=contextualRating(rating,r.q[k],moves.length,models[k]);
    assert(pred.adjusted);
    r[k]=estimate(pred.rating);
  }
  r.reduced=estimate(rating+.75*(r.smooth.raw-rating));
  for(const k of ['five','after'])r[k+'Soft']=estimate(soften(rating,r[k].raw));
  return r;
}
export function measure(moves,rating,models,cal,panel=false){
  const r=score(moves,rating,models,cal);
  if(!panel)return r;
  r.prefixChecks=prefixes(moves,rating,models,r);
  const {recovered,tail,cut}=identify(moves);
  r.long=cut>=10&&tail>=3&&4*tail>=moves.length;
  if(r.long)r.prefix=score(moves.slice(0,cut),rating,models,cal);
  r.recovery=recovered;
  r.partial=moves.some(m=>m.bestExpected<.35);
  return r;
}
