import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {mean,ratingStats} from '../E282-rating-models/metrics.mjs';
import {book,enrich} from './style.mjs';

export const grid=clock=>[
  {kind:'huber',clock,lambda:100,delta:250},
  {kind:'boost',clock,depth:3,rounds:160},
  {kind:'boost',clock,depth:4,rounds:320}
];
function fitRoute(train,validation,clock){
  const keep=r=>!clock||r.complete;
  const rows=train.filter(keep),v=validation.filter(keep);
  const ordinary=v.filter(r=>r.stratum==='ordinary'),center=mean(ordinary.map(r=>r.rating));
  const options=grid(clock).map(settings=>{
    const model=fitMoves(rows,settings);
    const prediction=r=>estimate(model,r);
    const offset=mean(ordinary.map(prediction))-center;
    const summarize=sample=>ratingStats(sample,r=>prediction(r)-offset);
    const overall=summarize(ordinary),high=summarize(v.filter(r=>r.rating>=2200));
    const subset=v.filter(r=>r.rating>=2500);
    const elite=subset.length?summarize(subset):{sides:0};
    console.log(settings.kind,settings.rounds||0,clock,'complete');
    return {settings,model,offset,center,overall,high,elite};
  });
  const min=Math.min(...options.map(x=>x.overall.mae));
  const best=options.filter(x=>x.overall.mae<=min+12).sort((a,b)=>a.high.mae-b.high.mae)[0];
  return {route:{model:best.model,offset:best.offset,center},report:{settings:best.settings,
    train:rows.length,trainHigh:rows.filter(r=>r.rating>=2200).length,
    trainElite:rows.filter(r=>r.rating>=2500).length,validation:v.length,
    choices:options.map(({model,...rest})=>rest)}};
}
export function fit(train,validation){
  assert(validation.every(r=>r.split==='validation'));
  const index=book(train);
  const a=train.map(r=>enrich(index,r,true)),v=validation.map(r=>enrich(index,r));
  const plain=fitRoute(a,v,false),timed=fitRoute(a,v,true);
  return {model:{index,plain:plain.route,timed:timed.route},development:{plain:plain.report,timed:timed.report}};
}
export function adjust(base,style,center){
  const delta=.68*(style-center)-.40*(base-center);
  return base+450*Math.tanh(delta/450);
}
export function combine(prior,plain,timed){
  const base=adjust(prior.plain,plain.value,plain.center);
  if(!prior.used||!timed)return {candidate:base,independent:plain.value,used:false,change:0};
  const proposed=adjust(prior.value,timed.value,timed.center);
  const change=Math.max(-100,Math.min(100,proposed-base));
  return {candidate:base+change,independent:timed.value,used:true,change};
}
export function apply(model,row,prior){
  const input=enrich(model.index,row);
  const route=({model,offset,center})=>({value:estimate(model,input)-offset,center});
  return combine(prior,route(model.plain),row.complete&&prior.used?route(model.timed):null);
}
