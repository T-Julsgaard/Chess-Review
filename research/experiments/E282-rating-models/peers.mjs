import assert from 'node:assert/strict';
import {contextPeers} from '../../../lib/public-scoring.js';

export const peerGrid=[200,400].flatMap(bandwidth=>[0,.25,1].map(mix=>({bandwidth,mix})));
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
// Peers sorted once. CRPS = E|X-y| - E|X-X'|/2, in quality points.
export function distribution(peers,weights,y){
  assert(peers.length===weights.length&&Number.isFinite(y)&&peers.length);
  let mass=0,sum=0,squares=0,distance=0,spread=0,rank=0;
  for(let i=0;i<weights.length;i++){
    const w=weights[i],x=peers[i].quality;
    assert(w>=0&&Number.isFinite(w)&&Number.isFinite(x)&&(!i||x>=peers[i-1].quality));
    distance+=w*Math.abs(x-y);
    spread+=w*(x*mass-sum);
    rank+=w*(x<y?1:x===y?.5:0);
    mass+=w;sum+=w*x;squares+=w*w;
  }
  assert(mass>0);
  return {crps:distance/mass-spread/(mass*mass),rank:rank/mass,effective:mass*mass/squares};
}
export function published(model){
  const sorted={...model,peers:model.peers.slice().sort((a,b)=>a.quality-b.quality)};
  return row=>{
    const {normalized,supported}=contextPeers(row.rating,sorted);
    return {...distribution(sorted.peers,normalized,row.quality),supported};
  };
}
export function fitPeers(train){
  assert(train.length&&train.every(r=>r.split==='train'));
  const keys=Object.keys(train[0].context);
  const scale=keys.map(k=>{
    const mu=mean(train.map(r=>r.context[k]));
    return Math.sqrt(mean(train.map(r=>(r.context[k]-mu)**2)))||1;
  });
  const peers=train.slice().sort((a,b)=>a.quality-b.quality);
  const vector=row=>keys.map((k,j)=>row.context[k]/scale[j]);
  const vectors=peers.map(vector);
  return (row,settings)=>{
    const x=vector(row);
    const logits=peers.map((p,i)=>{
      if(!settings)return 0;
      const z=(row.rating-p.rating)/settings.bandwidth;
      let d=0;
      for(let j=0;j<x.length;j++)d+=Math.min(9,(vectors[i][j]-x[j])**2);
      return -.5*(z*z+settings.mix*d);
    });
    const high=Math.max(...logits);
    return distribution(peers,logits.map(v=>Math.exp(v-high)),row.quality);
  };
}
const unit=Math.LN10/400;
export function shift({rank,effective},n){
  const pct=(rank*effective+.5)/(effective+1);
  return Math.tanh((Math.log(pct)-Math.log1p(-pct))/2)*n/(n+20)*effective/(effective+20);
}
export function score(rating,opponent,outcome){
  const z=unit*(rating-opponent),p=1/(1+Math.exp(-z));
  return {logLoss:Math.max(z,0)-outcome*z+Math.log1p(Math.exp(-Math.abs(z))),
    brier:(p-outcome)**2,p};
}
// Fit one nonnegative coefficient from out-of-fold training ranks. Gaussian
// penalty with 100 point scale on the maximum adjustment, capped at 400.
export function fitAdjustment(pairs){
  assert(pairs.length&&pairs.every(r=>r.split==='train'&&r.outOfFold&&
    [0,.5,1].includes(r.outcome)&&Math.abs(r.shift)<=1&&Number.isFinite(r.rating-r.opponent)));
  let lo=0,hi=400;
  for(let step=0;step<60;step++){
    const b=(lo+hi)/2;
    const derivative=pairs.reduce((s,r)=>{
      const {p}=score(r.rating+b*r.shift,r.opponent,r.outcome);
      return s+unit*r.shift*(p-r.outcome);
    },b/10000);
    if(derivative>0)hi=b;else lo=b;
  }
  return (lo+hi)/2;
}
