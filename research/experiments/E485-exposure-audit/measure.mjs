import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {assess} from '../E483-deeper-material/measure.mjs';

const builds=['sf19','sf18'];
const points=entry=>{
  const {score}=decode(entry.packed);
  return [engineExpectedPoints(score),expectedPoints(score,{slopePerPawn:.5})];
};
export function verdict(v,results){
  const proof=(i,k)=>results[i][k];
  const root=each(builds,k=>assess(proof(v.root,k),proof(v.captures[0],k),null));
  const both=f=>builds.every(k=>f(root[k],k));
  const resource=v.type==='declined'&&v.captures.some(i=>both((_,k)=>{
    const a=points(proof(i,k).at(-1)),b=points(proof(v.actual,k).at(-1));
    return a.every((t,j)=>t-b[j]>=.10-1e-12);
  }));
  const cleanTop=both((_,k)=>v.captures.some(i=>proof(i,k).length===1));
  return {...v,resource,cleanTop,top:both(x=>x.top),
    confirmed:both(x=>x.confirmed),severe:both(x=>x.severe),
    only19:root.sf19.confirmed&&!root.sf18.confirmed,
    only18:!root.sf19.confirmed&&root.sf18.confirmed};
}

export function summarize(items){
  const n=f=>items.filter(f).length;
  return {n:items.length,alert:n(x=>x.warning),top:n(x=>x.top),confirmed:n(x=>x.confirmed),
    severe:n(x=>x.severe),only19:n(x=>x.only19),only18:n(x=>x.only18),
    caught:n(x=>x.confirmed&&x.warning),caughtSevere:n(x=>x.severe&&x.warning),
    unconfirmedAlert:n(x=>x.warning&&!x.confirmed),unconfirmedTop:n(x=>x.warning&&x.top),
    cleanTop:n(x=>x.cleanTop),confirmedCleanTop:n(x=>x.confirmed&&x.cleanTop),
    resource:n(x=>x.resource),confirmedResource:n(x=>x.confirmed&&x.resource),
    survivingGames:new Set(items.filter(x=>x.confirmed&&!x.mate&&!x.veto).map(t=>t.gameId)).size,
    surviving:n(x=>x.confirmed&&!x.mate&&!x.veto),
    survivingSevere:n(x=>x.severe&&!x.mate&&!x.veto)};
}

export function report(cases,results,old){
  const items=cases.map(c=>verdict(c,results));
  const split=a=>({all:summarize(a),...each(['realized','declined','absent'],k=>summarize(a.filter(x=>x.type===k))),
    unpunished:summarize(a.filter(x=>x.type!=='realized')),
    focus:summarize(a.filter(x=>x.focus)),warned:summarize(a.filter(x=>x.warning)),
    unmarked:summarize(a.filter(x=>!x.warning))});
  const group=a=>each(['union','peers','moves'],m=>{
    const pool=a.filter(x=>m==='union'||x.methods.includes(m)),post=pool.filter(x=>!x.mate);
    return {pre:split(pool),post:split(post),mate:split(pool.filter(x=>x.mate))};
  });
  const total=group(items);
  for(const m of Object.keys(total)){
    const now=total[m].post.realized,ref=old.total[m].all;
    for(const k of ['n','confirmed','severe','only19','only18'])assert.equal(now[k],ref[k]);
    assert.equal(now.top,ref.best);
  }
  return {total,main:group(items.filter(t=>t.sample!=='supplement')),
    supplement:group(items.filter(t=>t.sample==='supplement')),
    bands:each(['below','lower','midLow','midHigh'],b=>group(items.filter(t=>t.sample!=='supplement'&&t.band===b)))};
}
