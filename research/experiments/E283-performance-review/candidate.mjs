import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {features} from '../E282-rating-models/features.mjs';
import {mean} from '../E282-rating-models/metrics.mjs';

// Compare exact score representations. A saturated WDL or a clipped CP
// loss alone cannot establish equal move value.
export function equivalent(a,b){
  if(a.mate!=null||b.mate!=null)return Number.isInteger(a.mate)&&a.mate!==0&&a.mate===b.mate;
  return Number.isFinite(a.cp)&&a.cp===b.cp&&a.wdl?.length===3&&a.wdl.every((x,i)=>x===b.wdl?.[i]);
}
export function inputs(decisions,raw,timeControl,clock){
  const rows=decisions.map(r=>{
    const pair=raw[r.ply-1];
    return {...r,top:r.top||equivalent(pair[0].score,pair.at(-1).score)};
  });
  const f=features(rows,timeControl);
  const ownFirst=decisions[0].ply%2?1:2;
  const complete=Array.isArray(clock)&&clock.length===raw.length&&
    clock.every(v=>Number.isFinite(v)&&v>=0)&&
    decisions.every(r=>r.ply===ownFirst||Number.isFinite(r.seconds));
  const {clockCoverage,...timing}=f.clock;
  return {rich:f.rich,clock:timing,complete:complete&&clockCoverage>0,n:rows.length,
    equal:rows.filter(r=>r.top).length,first:decisions.filter(r=>r.top).length};
}
export function build(rows,weighted){
  const settings={kind:'huber',lambda:10,delta:250};
  const fit=weighted?rows.flatMap(r=>(r.ratingTarget<1000||r.ratingTarget>=2200)?[r,r]:[r]):rows;
  return {weighted,plain:fitMoves(fit,{...settings,clock:false}),
    timed:fitMoves(fit.filter(r=>r.complete),{...settings,clock:true})};
}
export function predict(model,row){
  const plain=estimate(model.plain,row);
  const use=row.complete===true&&Object.keys(model.timed.impute).every(k=>Number.isFinite(row.clock?.[k]));
  const correction=use?100*Math.tanh((estimate(model.timed,row)-plain)/100):0;
  if(!Number.isFinite(plain+correction))throw Error('Non-finite prediction');
  return {value:plain+correction,plain,used:use,correction};
}
export function choose(train,validation){
  if(!validation.every(r=>r.split==='validation'))throw Error('Expected development rows');
  const grid=[false,true].map(weighted=>{
    const model=build(train,weighted);
    const loss=rows=>mean(rows.map(r=>Math.abs(predict(model,r).value-r.ratingTarget)));
    const overall=loss(validation),low=loss(validation.filter(r=>r.ratingTarget<1000)),
      high=loss(validation.filter(r=>r.ratingTarget>=2200));
    return {weighted,overall,low,high,tails:(low+high)/2,model};
  });
  const best=Math.min(...grid.map(r=>r.overall));
  const which=grid.filter(r=>r.overall<=best+15).sort((a,b)=>a.tails-b.tails)[0];
  return {selected:which.model,grid:grid.map(({model,...rest})=>rest)};
}
