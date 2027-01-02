import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {classify} from '../E481-cost-of-material/material.mjs';

const builds=['sf19','sf18'];
const count=(a,f)=>a.filter(f).length;
const points=entry=>{
  const {score}=decode(entry.packed);
  return [engineExpectedPoints(score),expectedPoints(score,{slopePerPawn:.5})];
};
const margin=(a,b)=>Math.min(...a.map((v,i)=>v-b[i]));
const above=x=>x>=.10-1e-12;

export function assess(root,reply,quiet){
  const a=points(root[0]),b=points(root.at(-1)),top=root.length===1;
  const kind=classify({best:a[0],played:b[0],curveBest:a[1],curvePlayed:b[1],top});
  const drop=margin(a,b);
  const c=points(reply.at(-1)),replyTop=reply.length===1;
  const gap=quiet?.length?Math.min(...quiet.map(r=>margin(c,points(r.at(-1))))):null;
  return {top,kind,confirmed:above(drop),severe:drop>=.30-1e-12,replyTop,
    gap,critical:gap!==null&&above(gap),stronger:gap!==null&&gap< -1e-12};
}

export function verdict(v,results){
  const a=each(builds,k=>assess(results[v.root][k],results[v.actual][k],
    v.quiet?.map(i=>results[i][k])));
  const both=f=>builds.every(k=>f(a[k]));
  return {kind:v.kind,methods:v.methods,sample:v.sample,band:v.band,focus:v.focus,
    confirmed:both(x=>x.confirmed),best:both(x=>x.top),
    severe:both(x=>x.severe),replyTop:both(x=>x.replyTop),
    critical:both(x=>x.critical),attributed:both(x=>x.confirmed&&x.critical),
    test:v.quiet!==null,available:!!v.quiet?.length,...a};
}

export function summary(items){
  const n=f=>count(items,f);
  const out={n:items.length,confirmed:n(v=>v.confirmed),severe:n(v=>v.severe),best:n(v=>v.best),
    only19:n(v=>v.sf19.confirmed&&!v.sf18.confirmed),only18:n(v=>v.sf18.confirmed&&!v.sf19.confirmed),
    neither:n(v=>!v.sf19.confirmed&&!v.sf18.confirmed),replyTop:n(v=>v.replyTop),
    test:n(v=>v.test),available:n(v=>v.available),critical:n(v=>v.critical),attributed:n(v=>v.attributed),
    ...each(builds,k=>({confirmed:n(v=>v[k].confirmed),top:n(v=>v[k].top),
      winning:n(v=>v[k].kind==='winning'),lost:n(v=>v[k].kind==='lost'),severe:n(v=>v[k].severe),
      substantial:n(v=>v[k].kind==='substantial'),other:n(v=>v[k].kind==='other'),
      replyTop:n(v=>v[k].replyTop),critical:n(v=>v[k].critical),stronger:n(v=>v[k].stronger)}))};
  assert.equal(out.n,out.confirmed+out.only19+out.only18+out.neither);
  assert(out.attributed<=out.confirmed&&out.attributed<=out.critical&&out.critical<=out.available);
  return out;
}

export function report(cases,results){
  const items=cases.map(c=>verdict(c,results));
  const group=a=>({all:summary(a),focus:summary(a.filter(t=>t.focus)),
    ...each(['top','winning','lost','severe','substantial','other'],k=>summary(a.filter(t=>t.kind===k)))});
  const split=a=>({union:group(a),shared:group(a.filter(t=>t.methods.length===2)),
    ...each(['moves','peers'],m=>group(a.filter(t=>t.methods.includes(m))))});
  const main=items.filter(t=>t.sample!=='supplement');
  return {total:split(items),main:split(main),supplement:split(items.filter(t=>t.sample==='supplement')),
    bands:each(['below','lower','midLow','midHigh'],b=>group(main.filter(t=>t.band===b)))};
}
