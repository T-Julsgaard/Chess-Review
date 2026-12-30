import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';

export const avg=(a,f)=>a.reduce((s,x)=>s+f(x),0)/a.length;
const mean=a=>avg(a,x=>x);
const config={kind:'boost',clock:false,depth:3,rounds:160};
const moments=values=>{
  const center=mean(values);
  return [center,Math.sqrt(avg(values,x=>(x-center)**2))];
};
// A prefix is the only input. Frozen predictions carry clock information
// on the timed route. Incomplete clock records fall back to board-only.
export function vector(series,n,key){
  assert(['plain','timed'].includes(key)&&[3,6].includes(n)&&series.length>=n);
  const a=series.slice(0,n),rich={};
  for(const name of Object.keys(a[0].rich)){
    rich[name]=avg(a,x=>x.rich[name]);
  }
  for(const k of key==='plain'?['plain']:['plain','timed']){
    const v=a.map(x=>x[k]);
    [rich[k+'Center'],rich[k+'Spread']]=moments(v);
    rich[k+'First']=mean(v.slice(0,3));
    if(n===6)rich[k+'Next']=mean(v.slice(3));
  }
  assert(Object.values(rich).every(Number.isFinite));
  return {rich};
}
export function partition(rows,fold,n,key){
  const fit=[],risk=[],validation=[];
  for(const [i,r] of rows.entries()){
    assert(Number.isInteger(r.fold)&&r.fold>=0&&r.fold<5);
    const v=vector(r.series,n,key);
    if(fold===r.fold){validation.push({i,v});continue}
    const base=v.rich[key+'First'];
    if(r.sample==='general')fit.push({...v,split:'train',ratingTarget:r.target});
    risk.push({...v,split:'train',ratingTarget:base-r.target>=100?200:0});
  }
  assert.equal(validation.length+risk.length,rows.length);
  return {fit,risk,validation};
}
export function applyFold(rows,fold,n,key){
  const {fit,risk,validation}=partition(rows,fold,n,key);
  const strength=fitMoves(fit,config),classifier=fitMoves(risk,config);
  const out=validation.map(({i,v})=>{
    const direct=estimate(strength,v);
    const score=Math.max(0,Math.min(1,estimate(classifier,v)/200));
    assert(Number.isFinite(score)&&Number.isFinite(direct));
    return {i,direct,score};
  });
  return {out,fit:fit.length,risk:risk.length};
}
export function crossfit(rows,key){
  const out=rows.map(({series,start,target,sample})=>({
    start,target,general:sample==='general',first:series[0][key],
    base:avg(series.slice(0,3),x=>x[key]),six:avg(series,x=>x[key])}));
  const counts=[];
  for(let fold=0;fold<5;fold++){
    for(const n of [3,6]){
      const {out:predictions,fit,risk}=applyFold(rows,fold,n,key);
      for(const {i,direct,score} of predictions){
        assert.equal(rows[i].fold,fold);
        assert.equal(out[i]['direct'+n],undefined);
        out[i]['direct'+n]=direct;
        out[i]['score'+n]=score;
      }
      counts.push({fold,n,fit,risk,validation:predictions.length});
    }
    console.log('Finished',key,'fold',fold+1);
  }
  assert(out.every(r=>[r.direct3,r.direct6,r.score3,r.score6].every(Number.isFinite)));
  return {out,counts};
}
