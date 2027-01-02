import assert from 'node:assert/strict';
import {contextPeers} from '../../../lib/public-scoring.js';
import {soften} from '../E313-narrow-peers/model.mjs';
import {score} from '../E452-rating-contrasts/ratings.mjs';

export function geometry(peers,y,dist,triple){
  const w=dist.normalized;
  assert.equal(peers.length,w.length);
  if(triple)assert.equal(w.length%3,0);
  let min=Infinity,max=-Infinity,mean=0,local=0,weight=0,squares=0,player=0,mass=0;
  let below=0,above=0;
  for(let i=0;i<w.length;i++){
    const r=peers[i].rating;
    assert(Number.isFinite(r)&&Number.isFinite(w[i])&&w[i]>=0);
    min=Math.min(min,r);max=Math.max(max,r);
    mass+=w[i];mean+=w[i]*r;squares+=w[i]*w[i];
    if(Math.abs(r-y)<=200){local++;weight+=w[i];}
    if(r<y)below++;else if(r>y)above++;
    if(triple&&i%3===2)player+=(w[i]+w[i-1]+w[i-2])**2;
  }
  assert(Math.abs(mass-1)<1e-9);
  assert(Math.abs(squares*dist.effectiveSides-1)<1e-9);
  return {min,max,n:w.length,below,above,mean,drift:mean-y,local,weight,
    sides:dist.effectiveSides,players:triple?1/player:null,supported:dist.supported};
}

export function reference(peers){
  const bins=new Map(),values=[],counts=[];
  for(const p of peers){
    assert(p.weight===1&&Number.isInteger(p.rating)&&p.rating>0);
    if(!bins.has(p.rating)){bins.set(p.rating,values.length);values.push(p.rating);counts.push(0);}
    counts[bins.get(p.rating)]++;
  }
  const min=Math.min(...values),max=Math.max(...values);
  // Dropping the common center-squared term keeps distant centers stable.
  const a=values.map(r=>-.5*(r/200)**2),v=values.map(r=>r/40000);
  const buffer=new Float64Array(a.length);
  function offset(center,y){
    let high=-Infinity;
    for(let i=0;i<a.length;i++){
      const logit=a[i]+center*v[i];
      buffer[i]=logit;
      if(logit>high)high=logit;
    }
    let mass=0,residual=0;
    for(let i=0;i<a.length;i++){
      const w=counts[i]*Math.exp(buffer[i]-high);
      mass+=w;residual+=w*(values[i]-y);
    }
    return residual/mass;
  }
  return function solve(y){
    if(y<=min||y>=max)return {reason:'outside'};
    let lo=y-200,hi=y+200;
    while(offset(lo,y)>0){lo=y-2*(y-lo);assert(lo> -1e9);}
    while(offset(hi,y)<0){hi=y+2*(hi-y);assert(hi<1e9);}
    let center;
    for(let i=0;i<64;i++){
      center=(lo+hi)/2;
      const d=offset(center,y);
      if(Math.abs(d)<1e-8)break;
      if(d<0)lo=center;else hi=center;
    }
    const logs=values.map((_,i)=>a[i]+center*v[i]);
    const high=Math.max(...logs),exps=logs.map(x=>Math.exp(x-high));
    const weights=peers.map(p=>exps[bins.get(p.rating)]);
    const mass=weights.reduce((s,x)=>s+x,0),normalized=weights.map(w=>w/mass);
    const effectiveSides=1/normalized.reduce((s,x)=>s+x*x,0);
    const dist={normalized,effectiveSides,supported:effectiveSides>=20};
    const info=geometry(peers,y,dist,true);
    assert(Math.abs(info.mean-y)<1e-6);
    const reason=info.players<20?'sparse':info.weight<.5?'distant':null;
    if(!reason)assert(dist.supported);
    return {reason,info,center,dist};
  };
}

export function estimate(y,quality,field,peers,{normalized,effectiveSides:n,supported}){
  assert(supported&&Number.isFinite(quality)&&peers.length===normalized.length);
  let t=0;
  for(let i=0;i<peers.length;i++){
    const q=peers[i][field];
    if(q<=quality)t+=normalized[i]*(q===quality?.5:1);
  }
  const percentile=(t*n+.5)/(n+1);
  const rating=y+400/Math.log(10)*(Math.log(percentile)-Math.log1p(-percentile));
  return {...score(soften(y,rating)),percentile};
}
export function local(y,model,solve){
  const dist=contextPeers(y,model);
  const original=geometry(model.peers,y,dist,true);
  const adjusted=solve(y);
  const {reason,info,center}=adjusted;
  return {original,dist,adjusted,summary:{original,reason,center: center??null,centered:info??null}};
}
