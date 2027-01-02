import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {compare} from '../E381-peer-tails/effects.mjs';
import {classify} from '../E439-peer-transition/transition.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const eps=1e-12;
export function kept({base,beginner},y,start,end){
  if(y>=end)return true;
  const w=y<=start?1:(end-y)/(end-start);
  for(let k=0;k<2;k++)if((1-w)*base[k]+w*beginner[k]>.1+eps)return false;
  return true;
}

export function crossing(g,width){
  if(kept(g,0,0,1))return null;
  if(!width)return 0;
  let a=0,b=width;
  while(b-a>1){
    const j=(a+b)>>1;
    if(kept(g,j,0,width))b=j;else a=j;
  }
  return b;
}

export function stability(low,width){
  const n=new Uint32Array(width+1);
  let changed=0;
  for(const g of low){
    const k=crossing(g,width);
    if(k!==null){n[k]++;changed++;}
  }
  const peak=Math.max(...n);
  return {peak,changed,offset:n.indexOf(peak)};
}

function flatten(players,details){
  const low=[];
  for(const [i,p] of players.entries()){
    const pair=pairIndices(p.games.map(g=>g.legacy)).all;
    for(const [j,g] of p.games.entries()){
      if(g.legacy.raw!==-1)continue;
      const v=details[3*i+j];
      assert([...v.base,...v.beginner].every(Number.isFinite));
      assert(v.base.every(x=>x<=.10+eps));
      assert.equal(kept(v,v.y,1000,1400),classify(v,-1)===-1);
      low.push({...v,idx:names.indexOf(band(p.y)),first:p.y,w:p.weight,
        side:pair?.[0]===j?'clean':pair?.[1]===j?'other':null});
    }
  }
  return low;
}

export function measure(low,start,end,edge){
  const clean=[0,0,0,0,0,0],other=clean.slice(),vol=clean.slice(),net=clean.slice();
  let total=0,saved=0,local=0,fixed=0;
  for(const r of low){
    const {idx,y,w,side,first}=r,retain=kept(r,y,start,end);
    if(kept(r,y-1,start,end)!==kept(r,y+1,start,end))local++;
    if(kept(r,first,start,end)!==retain)fixed++;
    if(retain)vol[idx]++;
    if(side===null)continue;
    if(retain)(side==='clean'?clean:other)[idx]++;
    else net[idx]+=side==='clean'?1:-1;
    if(side==='other'&&idx<5){
      total+=w;
      if(retain)saved+=w;
    }
  }
  assert(total>0);
  return {start,end,width:end-start,clean,other,vol,net,retention:saved/total,local,fixed,
    peak:edge.peak,boundary:start+edge.offset,changed:edge.changed};
}

export function screens(r,limits){
  const beginner=r.clean[0]<=limits[0]&&r.clean[1]<=limits[1];
  const intermediate=r.net[2]>=0&&r.net[3]>=0;
  const balance=beginner&&intermediate;
  const eligible=balance&&r.retention>=.90-eps;
  return {beginner,intermediate,balance,eligible,
    stronger:eligible&&r.net[0]>=0&&r.net[1]>=0};
}

function primary(players,details){
  const changed=players.map((p,i)=>({...p,games:p.games.map((g,j)=>{
    const x=details[i*3+j],v=g.legacy;
    const raw=v.raw===-1&&!kept(x,x.y,1000,1100)?0:v.raw;
    return {...g,peer:{raw,rounded:raw,vetoed:v.vetoed}};
  })}));
  const table=compare(changed,'june');
  const keys=['vs.legacy.all.net','vs.legacy.exceptional.net','vs.legacy.lowTwice','kept.all.otherLow',
    'kept.all.cleanerHigh','peer.supported','peer.low','peer.all.net'];
  return each([...names,'under2000'],g=>each(keys,k=>table[g].metrics[k]));
}

function frontier(){
  return {count:0,bestRetention:null,smallestPeak:null,widest:null};
}
function add(f,r){
  f.count++;
  if(!f.bestRetention||r.retention>f.bestRetention.retention)f.bestRetention=r;
  if(!f.smallestPeak||r.peak<f.smallestPeak.peak)f.smallestPeak=r;
  if(!f.widest||r.width>f.widest.width)f.widest=r;
}

export function evaluate(players,details,base){
  const low=flatten(players,details);
  const edges=Array.from({length:601},(_,i)=>stability(low,i));
  const calculate=(s,e)=>measure(low,s,e,edges[e-s]);
  const prior=calculate(1000,1400),h=base.outcomes.under2000.metrics;
  for(const [i,b] of names.entries()){
    assert.equal(prior.clean[i],base.outcomes[b].cases.all.clean.counts.transition.n);
    assert.equal(prior.other[i],base.outcomes[b].cases.all.other.counts.transition.n);
    assert.equal(prior.vol[i],base.volumes[b].n);
  }
  assert(Math.abs(prior.retention-h['kept.all.otherLow'].rate)<eps);
  const reference=primary(players,details);
  const chosen=calculate(1000,1100);
  assert(Math.abs(chosen.retention-reference.under2000['kept.all.otherLow'].rate)<eps);
  for(const [i,b] of names.entries()){
    const m=reference[b]['vs.legacy.all.net'];
    assert.equal(chosen.net[i],2*m.n);
    assert.equal(chosen.vol[i],reference[b]['peer.low'].n);
  }
  const fixed=[[1000,1000],[1000,1001],[1000,1025],[1000,1050],[1000,1100],[1000,1200],
    [1000,1400],[900,1000],[800,1000],[900,1100],[950,1050]].map(([s,e])=>calculate(s,e));
  const bounds=each(['all','anchored','inside','short'],()=>each(
    ['beginner','intermediate','balance','eligible','stronger'],frontier));
  let n=0;
  for(let s=800;s<=1000;s++)for(let e=1000;e<=1400;e++){
    const r=calculate(s,e),ok=screens(r,prior.clean);n++;
    for(const [k,accept] of Object.entries(ok))if(accept){
      add(bounds.all[k],r);
      if(s===1000)add(bounds.anchored[k],r);
      if(e===1000)add(bounds.inside[k],r);
      if(e-s<=400)add(bounds.short[k],r);
    }
  }
  assert.equal(n,80601);
  return {n,lows:low.length,fixed,reference,bounds,primary:screens(chosen,prior.clean)};
}
