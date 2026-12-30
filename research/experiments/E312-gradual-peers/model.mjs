import assert from 'node:assert/strict';
import {contextPeers,contextualRating} from '../../../lib/public-scoring.js';
import {evaluate,measures,fit} from '../E311-sf19-peers/model.mjs';
import {identify} from '../E302-zero-opportunity/metrics.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

export const candidates=['smooth','reduced','guard'];
export const methods=['shipped','wdl','accuracy','ending',...candidates];
export function weight(best){
  assert(best>=0&&best<=1);
  const x=Math.min(1,best/.35);
  return x*x*(3-2*x);
}
export function gradual(moves){
  let total=0,squares=0,loss=0;
  for(const m of moves){
    assert(m.eligible&&m.quality>=0&&m.quality<=100);
    const w=weight(m.bestExpected);
    total+=w;squares+=w*w;loss+=w*(100-m.quality);
  }
  assert(total>0,'Missing opportunity');
  return {smooth:Math.max(0,100-loss/total),total,effective:total*total/squares};
}
export function trainPeers(train){
  const models=fit(train);
  models.smooth={bandwidth:200,peers:train.map(({rating,q})=>({rating,quality:q.smooth,weight:1}))};
  return models;
}
const estimate=raw=>({raw,shown:display(raw)});
export function displays(rating,old,raw){
  const reduced=rating+.75*(raw-rating);
  const guard=display(old)<display(rating)?Math.max(old,reduced):reduced;
  return {smooth:estimate(raw),reduced:estimate(reduced),guard:estimate(guard)};
}
// Reuse weights across prefixes of one game, in original summation order.
function lookup(rating,model){
  const {normalized:w,effectiveSides:n,supported}=contextPeers(rating,model);
  assert(supported);
  const values=model.peers.map(p=>p.quality);
  return q=>{
    let p=0;
    for(let i=0;i<values.length;i++)if(values[i]<=q)p+=w[i]*(values[i]===q?.5:1);
    p=(p*n+.5)/(n+1);
    return rating+400/Math.log(10)*(Math.log(p)-Math.log1p(-p));
  };
}
function prefixes(moves,rating,models,cal,row){
  const hard=lookup(rating,models.ending),smooth=lookup(rating,models.smooth);
  const current=lookup(rating,cal.context.sf19.model);
  assert.equal(hard(row.q.ending),row.ending.raw);
  assert.equal(smooth(row.q.smooth),row.smooth.raw);
  assert.equal(current(row.q.wdl),row.shipped.raw);
  const counts={tested:0,zero:0,hardQuality:0,ending:0,smooth:0,reduced:0,guard:0};
  function at(i){
    const part=moves.slice(0,i),q=measures(part),s=gradual(part).smooth;
    return {q,s,ending:estimate(hard(q.ending)),...displays(rating,current(q.wdl),smooth(s))};
  }
  for(let i=10;i<moves.length;i++)if(moves[i].top){
    const a=at(i),b=at(i+1);
    counts.tested++;
    if(!moves[i].bestExpected){counts.zero++;assert.equal(a.s,b.s)}
    assert(b.s>=a.s);
    if(b.q.ending<a.q.ending)counts.hardQuality++;
    for(const k of ['ending',...candidates])if(b[k].shown<a[k].shown)counts[k]++;
  }
  return counts;
}
function score(moves,rating,models,cal){
  const r=evaluate(moves,rating,models,cal);
  assert(['shipped','wdl','accuracy','ending'].every(k=>r[k].supported));
  Object.assign(r.q,gradual(moves));
  const pred=contextualRating(rating,r.q.smooth,moves.length,models.smooth);
  assert(pred.adjusted);
  return Object.assign(r,displays(rating,r.shipped.raw,pred.rating));
}
export function measure(moves,rating,models,cal,panel=false){
  const r=score(moves,rating,models,cal);
  if(!panel)return r;
  r.prefixChecks=prefixes(moves,rating,models,cal,r);
  if(r.q.trim)r.prefix=score(moves.slice(0,r.q.cut),rating,models,cal);
  r.recovery=identify(moves).recovered;
  r.partial=moves.some(m=>m.bestExpected<.35);
  r.refit=estimate(contextualRating(rating,r.q.accuracy,moves.length,models.ending).rating);
  return r;
}
