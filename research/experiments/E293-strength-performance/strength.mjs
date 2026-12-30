import assert from 'node:assert/strict';
import {mean} from '../E282-rating-models/metrics.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

export const avg=(a,f)=>mean(a.map(f));
const abs=Math.abs;
export const quantile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(p*a.length)-1];
export const range=a=>Math.max(...a)-Math.min(...a);

// Resample one contrast per focal player. All six primary contrasts
// share the two-sided family-wise error budget.
export function interval(values){
  if(!values.length)return null;
  let seed=293;
  const n=values.length,draws=new Float64Array(20000);
  for(let i=0;i<draws.length;i++){
    let sum=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=values[Math.floor(seed/4294967296*n)];
    }
    draws[i]=sum/n;
  }
  draws.sort();
  const k=Math.floor(draws.length*.025/6);
  return {players:n,gain:mean(values),lower:draws[k],upper:draws[draws.length-1-k]};
}
export function errors(group,e,key){
  const y=group[0].rating,a=group.map(r=>r[e][key]),center=mean(a);
  assert(a.length===3&&a.every(Number.isFinite));
  const d=a.map(v=>abs(v-y));
  const singleMSE=avg(a,v=>(v-y)**2),tripleMSE=(center-y)**2,spread=avg(a,v=>(v-center)**2);
  assert(abs(singleMSE-tripleMSE-spread)<1e-6);
  return {single:mean(d),first:d[0],two:abs(mean(a.slice(0,2))-y),three:abs(center-y),
    firstVsLater:avg(group.slice(1),r=>abs(a[0]-r.rating)),
    contemporaneous:avg(group,r=>abs(r[e][key]-r.rating)),
    gain:mean(d)-abs(center-y),bias:center-y,range:range(a),singleMSE,tripleMSE,spread,
    over300:avg(d,x=>Number(x>300)),tripleOver300:Number(abs(center-y)>300),
    sameDisplay:Number(range(a.map(display))===0),d};
}
function summarize(a){
  const result={};
  for(const key of Object.keys(a[0]))if(key!=='d')result[key]=avg(a,x=>x[key]);
  const d=a.flatMap(x=>x.d);
  return {...result,median:quantile(d,.5),p80:quantile(d,.8),p90:quantile(d,.9),
    share:result.singleMSE?result.spread/result.singleMSE:null,
    tripleBeatsFirst:avg(a,x=>Number(x.three<x.first)),
    tripleWorseFirst:avg(a,x=>Number(x.three>x.first)),medianRange:quantile(a.map(x=>x.range),.5)};
}
export function strength(groups,e,primary){
  if(!groups.length)return {players:0};
  const out={players:groups.length,ratingRange:avg(groups,g=>range(g.map(r=>r.rating))),
    drift50:avg(groups,g=>Number(range(g.map(r=>r.rating))>=50))};
  for(const k of ['shipped','plain','strength']){
    const a=groups.map(g=>errors(g,e,k));
    out[k]=summarize(a);
    if(k==='strength'&&primary){
      const ci=interval(a.map(x=>x.gain));
      out.ci=ci;
      out.status=ci.players<150?'unresolved':ci.gain>=20&&ci.lower>0?'pass':'fail';
      const first=interval(a.map(x=>x.first-x.three));
      out.firstSensitivity=first;
    }
  }
  if(e==='sf19'){
    const rows=groups.flat().filter(r=>Number.isFinite(r.sf19.baseline));
    const same=r=>display(r.sf19.contextRating)===display(r.rating);
    const all=groups.filter(g=>g.every(r=>Number.isFinite(r.sf19.baseline)));
    out.context={supported:rows.length,sides:3*groups.length,
      sameInput:rows.filter(same).length,complete:all.length,
      allSameInput:all.filter(g=>g.every(same)).length,
      sameDisplay:all.filter(g=>range(g.map(r=>display(r.sf19.contextRating)))===0).length,
      meanDisplayRange:all.length?avg(all,g=>range(g.map(r=>display(r.sf19.contextRating)))):null};
  }
  return out;
}
