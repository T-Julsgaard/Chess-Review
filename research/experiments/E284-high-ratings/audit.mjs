import assert from 'node:assert/strict';
import {mean,ratingStats} from '../E282-rating-models/metrics.mjs';

export const methods=['median','shipped','previous','independent','candidate'];
const controls=['shipped','previous'];
export function paired(rows,baseline,elite=false){
  const groups=new Map();
  for(const r of rows){
    if(!groups.has(r.id))groups.set(r.id,{sum:0,count:0});
    const g=groups.get(r.id);
    g.sum+=Math.abs(r[baseline]-r.rating)-Math.abs(r.candidate-r.rating);g.count++;
  }
  const a=[...groups.values()],n=a.length;
  assert(n>0);
  let seed=284;
  const draws=new Float64Array(10000);
  for(let i=0;i<draws.length;i++){
    let sum=0,count=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const g=a[Math.floor(n*seed/4294967296)];
      sum+=g.sum;count+=g.count;
    }
    draws[i]=sum/count;
  }
  draws.sort();
  return {games:n,gain:a.reduce((s,g)=>s+g.sum,0)/rows.length,equalGames:mean(a.map(g=>g.sum/g.count)),
    lower:draws[elite?249:31],upper:draws[elite?9750:9968]};
}
export function summary(rows){
  const games=new Set(rows.map(r=>r.id)).size;
  if(!games)return {games,sides:0};
  return {games,sides:rows.length,meanRating:mean(rows.map(r=>r.rating)),...Object.fromEntries(methods.map(k=>{
    const predictions=rows.map(r=>r[k]);
    return [k,{...ratingStats(rows,r=>r[k]),meanPrediction:mean(predictions),
      above2200:predictions.filter(x=>x>=2200).length,above2500:predictions.filter(x=>x>=2500).length}];
  }))};
}
const bands={low:r=>r.rating<1000,middle:r=>r.rating>=1000&&r.rating<1800,
  strong:r=>r.rating>=1800&&r.rating<2200,upper:r=>r.rating>=2200&&r.rating<2500,
  elite:r=>r.rating>=2500,short:r=>r.n>=10&&r.n<=14};
export function evaluate(rows){
  assert(rows.every(r=>r.n>=10&&Math.abs(r.change)<=100+1e-8));
  const ordinary=rows.filter(r=>r.stratum==='ordinary');
  const groups={ordinary:r=>r.stratum==='ordinary',high:r=>r.rating>=2200,...bands,
    shortOrdinary:r=>r.stratum==='ordinary'&&bands.short(r),
    ordinaryUnder2200:r=>r.stratum==='ordinary'&&r.rating<2200,
    ordinaryHigh:r=>r.stratum==='ordinary'&&r.rating>=2200,extraHigh:r=>r.rating>=2700,
    perfect:r=>r.equal===r.n,nearPerfect:r=>r.equal>=.9*r.n};
  const results={},violations=[],unresolved=[];
  for(const [name,fn] of Object.entries(groups)){
    const sample=rows.filter(fn),x=results[name]=summary(sample);
    if((name==='high'||name==='elite')&&x.games){
      x.paired=Object.fromEntries(controls.map(c=>[c,paired(sample,c,name==='elite')]));
      if(name==='high'&&x.games>=150)for(const [k,v] of Object.entries(x.paired)){
        if(v.gain<40||v.lower<=0)violations.push('high vs '+k);
      }
    }
    if(Object.hasOwn(bands,name)){
      if(x.games<40)unresolved.push(name);
      else if(x.candidate.mae>Math.min(x.previous.mae,x.shipped.mae)+25)violations.push(name);
    }
  }
  if(results.high.games<150)unresolved.push('high claim');
  if(results.elite.games<50)unresolved.push('elite claim');
  const x=results.ordinary;
  if(x.candidate.mae>=x.shipped.mae)violations.push('ordinary vs shipped');
  if(x.candidate.mae>x.previous.mae+12)violations.push('ordinary vs previous');
  if(Math.abs(x.candidate.bias)>35)violations.push('ordinary bias');
  return {violations,unresolved,ordinaryTimed:ordinary.filter(r=>r.used).length,
    maxChange:Math.max(...rows.map(r=>Math.abs(r.change))),...results};
}
