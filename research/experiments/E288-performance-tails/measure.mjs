import assert from 'node:assert/strict';
import {mean,ratingStats} from '../E282-rating-models/metrics.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

export const engines=['sf19','sf18'];
const minMass=30,eps=1e-12;
export const flag=p=>p>=.8-eps?1:p<=.2+eps?-1:0;
const rate=(a,f)=>mean(a.map(x=>Number(f(x))));
const count=(a,f)=>a.filter(f).length;
const improved=d=>d>=.2-eps;
const separated=d=>d>=.03-eps;

// The moves-only rank has no rating argument. Context uses the rating
// solely to weight a fixed reference population from the same engine.
export function rank(series,value,rating=null){
  assert(Number.isFinite(value)&&series.length);
  let u=0,v=0,m=0;
  for(const s of series){
    assert(Number.isFinite(s.value));
    const w=rating===null?1:Math.exp(-.5*((rating-s.rating)/200)**2);
    u+=w*(s.value<value?1:s.value===value?.5:0);
    v+=w;m+=w*w;
  }
  assert(v>0&&m>0);
  const effective=v*v/m;
  return {effective,rank:effective>=minMass?u/v:null};
}
export function lookup(ref){
  assert(ref.length>=minMass&&ref.every(r=>r.rating>=400&&r.rating<2500));
  const map={};
  for(const e of engines){
    const column=k=>ref.map(r=>({value:r[e][k],rating:r.rating}));
    const quality=column('quality'),shipped=column('shipped'),strength=column('strength');
    map[e]=(x,rating)=>{
      const peer=rank(quality,x.quality,rating);
      return {...x,effective:peer.effective,context:peer.rank,
        moves:rank(quality,x.quality).rank,current:rank(shipped,x.shipped).rank,
        e284:rank(strength,x.strength).rank};
    };
  }
  return row=>({...row,...Object.fromEntries(engines.map(e=>[e,map[e](row[e],row.rating)]))});
}
export function interval(values){
  assert(values.length&&values.every(x=>[-1,0,1].includes(x)));
  let seed=288;
  const samples=new Float64Array(10000);
  for(let i=0;i<samples.length;i++){
    let sum=0;
    for(let j=0;j<values.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=values[Math.floor(values.length*seed/4294967296)];
    }
    samples[i]=sum/values.length;
  }
  samples.sort();
  return {gain:mean(values),lower:samples[82],upper:samples[9917]};
}
export function summary(pairs,k){
  const gap=r=>r.win[k]-r.loss[k];
  const high=r=>flag(r.win[k])===1,low=r=>flag(r.loss[k])===-1;
  return {ordered:count(pairs,r=>gap(r)>eps),ties:count(pairs,r=>Math.abs(gap(r))<=eps),
    separated:count(pairs,r=>improved(gap(r))),reverseSeparated:count(pairs,r=>improved(-gap(r))),
    meanGap:mean(pairs.map(gap)),
    winHigh:count(pairs,high),lossLow:count(pairs,low),both:count(pairs,r=>high(r)&&low(r)),
    winLow:count(pairs,r=>flag(r.win[k])===-1),lossHigh:count(pairs,r=>flag(r.loss[k])===1)};
}
function qualify(pairs,baseline,candidate){
  const d=pairs.filter(r=>separated(r.otherGap));
  if(!d.length)return {n:0};
  const pass=(r,k)=>Number(improved(r.win[k]-r.loss[k]));
  const delta=d.map(r=>pass(r,candidate)-pass(r,baseline));
  return {n:d.length,old:count(d,r=>pass(r,baseline)),proposed:count(d,r=>pass(r,candidate)),
    gained:count(delta,x=>x===1),lost:count(delta,x=>x===-1),...interval(delta)};
}
export function compare(pairs,engine,baseline,candidate){
  const other=engine==='sf19'?'sf18':'sf19';
  const rows=pairs.map(({win,loss,band})=>({band,win:win[engine],loss:loss[engine],
    otherGap:loss[other].wdl-win[other].wdl})).filter(r=>[baseline,candidate].every(k=>
      Number.isFinite(r.win[k])&&Number.isFinite(r.loss[k])));
  const failures=[],unresolved=[],coverage=rows.length/pairs.length;
  if(coverage<.95)failures.push('coverage');
  const primary=qualify(rows,baseline,candidate);
  if(primary.n<50)unresolved.push('primary');
  else if(primary.gain<.05-eps||primary.lower<=0)failures.push('primary');
  const groups={};
  for(const band of ['all',...new Set(pairs.map(p=>p.band))]){
    const a=band==='all'?rows:rows.filter(r=>r.band===band),n=a.length;
    const total=band==='all'?pairs.length:count(pairs,p=>p.band===band);
    groups[band]={n,total};
    if(n<30)unresolved.push(band);
    if(!n)continue;
    const old=summary(a,baseline),proposed=summary(a,candidate);
    Object.assign(groups[band],{old,proposed});
    if(band==='all'){
      for(const field of ['winLow','lossHigh'])if(proposed[field]-old[field]>.05*n+eps)failures.push(field);
    }
    if((n>=30||band==='all')&&old.ordered-proposed.ordered>(band==='all'?.05:.10)*n+eps)failures.push('order/'+band);
  }
  const slices={};
  for(const [key,predicate] of Object.entries({aligned:g=>separated(g),reverse:g=>separated(-g),
    similar:g=>Math.abs(g)<.01-eps})){
    const a=rows.filter(r=>predicate(r.otherGap));
    slices[key]=a.length?{n:a.length,old:summary(a,baseline),proposed:summary(a,candidate)}:{n:0};
  }
  return {engine,baseline,candidate,coverage,primary,groups,slices,failures,unresolved};
}
function numeric(pairs,engine,k){
  const value=r=>k==='header'?r.rating:r[engine][k],shift=r=>display(value(r))-display(r.rating);
  const rows=pairs.flatMap(r=>[r.win,r.loss]);
  const {mae,bias,p90}=ratingStats(rows,value);
  return {mae,bias,p90,ordered:count(pairs,r=>display(value(r.win))>display(value(r.loss))),
    unchanged:count(rows,r=>!shift(r)),winHigher:count(pairs,r=>shift(r.win)>0),
    lossLower:count(pairs,r=>shift(r.loss)<0),both:count(pairs,r=>shift(r.win)>0&&shift(r.loss)<0),
    meanWinShift:mean(pairs.map(r=>shift(r.win))),meanLossShift:mean(pairs.map(r=>shift(r.loss)))};
}
export function consistency(rows,key){
  const a=rows.filter(r=>engines.every(e=>Number.isFinite(r[e][key])));
  const tags=a.map(r=>engines.map(e=>flag(r[e][key])));
  const any=tags.filter(([x,y])=>x||y);
  return {n:a.length,any:any.length,sameExtreme:count(any,([x,y])=>x===y),
    opposite:count(any,([x,y])=>x*y===-1),agreement:count(tags,([x,y])=>x===y)};
}
export function evaluate(pairs){
  assert(pairs.length&&new Set(pairs.map(p=>p.id)).size===pairs.length);
  const main=[compare(pairs,'sf19','baseline','context'),
    ...engines.map(e=>compare(pairs,e,'current','moves'))];
  const bands={},all=pairs.flatMap(p=>[p.win,p.loss]);
  for(const b of ['all',...new Set(pairs.map(p=>p.band))]){
    const a=b==='all'?pairs:pairs.filter(p=>p.band===b);
    const out=bands[b]={pairs:a.length,header:numeric(a,null,'header')};
    for(const e of engines){
      out[e]={wdlOrdered:count(a,p=>p.win[e].wdl<p.loss[e].wdl),
        shipped:numeric(a,e,'shipped'),strength:numeric(a,e,'strength')};
      if(e==='sf19')out[e].context=numeric(a,e,'contextRating');
    }
  }
  const stability=Object.fromEntries(['current','e284','moves','context'].map(k=>[k,consistency(all,k)]));
  const controls={};
  for(const e of engines){
    const aligned=pairs.filter(p=>separated(p.loss[e].wdl-p.win[e].wdl));
    const reverse=pairs.filter(p=>separated(p.win[e].wdl-p.loss[e].wdl));
    const ordered=(r,k)=>r.win[e][k]>r.loss[e][k];
    const supported=pairs.filter(p=>[p.win,p.loss].every(r=>Number.isFinite(r[e].context)));
    controls[e]={peerPairs:supported.length,minEffective:Math.min(...all.map(r=>r[e].effective)),
      aligned:aligned.length,reverse:reverse.length,
      context:supported.length?summary(supported.map(p=>({win:p.win[e],loss:p.loss[e]})),'context'):null,
      strength:summary(pairs.map(p=>({win:p.win[e],loss:p.loss[e]})),'e284'),
      byStrength:rate(pairs,r=>ordered(r,'strength'))};
  }
  return {main,bands,controls,stability};
}
