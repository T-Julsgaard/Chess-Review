import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {each} from '../E371-comparable-loss/loss.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {verdict} from '../E449-deeper-feedback/stability.mjs';

const eps=1e-12,scales=['curve','wdl'],labels=['sf19Only','sf18Only','both','neither'];
const count=(rows,f)=>rows.reduce((s,r)=>s+Number(f(r)),0);
const mean=(rows,f)=>rows.length?count(rows,f)/rows.length:null;
const label=(a,b)=>a?(b?'both':'sf19Only'):(b?'sf18Only':'neither');
const passes=x=>x>=.30-eps;
const score=v=>({curve:expectedPoints(v,{slopePerPawn:.5}),wdl:engineExpectedPoints(v),cp:v.cp??null});
const loss=(a,b)=>Math.max(0,Math.min(...scales.map(k=>a[k]-b[k])));
export function detail(pair){
  const decoded=pair.map(v=>decode(v.packed));
  const best=score(decoded[0].score),played=score(decoded.at(-1).score);
  const x=loss(best,played),gaps=each(scales,k=>best[k]-played[k]);
  assert.equal(x,verdict(pair).loss);
  const gate=passes(gaps.curve)?(passes(gaps.wdl)?'pass':'wdl'):(passes(gaps.wdl)?'curve':'both');
  return {best,played,gaps,gate,x,move:decoded[0].bestmove};
}
export function split(a,b){
  const from=Number(passes(a.x)),to=Number(passes(b.x));
  assert.equal(from,0);assert.equal(to,1);
  const best=Number(passes(loss(b.best,a.played)));
  const played=Number(passes(loss(a.best,b.played)));
  const source=best?(played?'either':'best'):(played?'played':'joint');
  const bestCredit=.5*(best-from+to-played);
  return {source,bestCredit,playedCredit:1-bestCredit};
}
export function classify(pair){
  const a=detail(pair.sf19),b=detail(pair.sf18);
  const name=label(passes(a.x),passes(b.x));
  const [yes,no]=name==='sf18Only'?[b,a]:[a,b];
  const crossed=passes(a.x)!==passes(b.x);
  return {name,same:a.move===b.move,a,b,yes,no,crossed,
    curve:label(passes(a.gaps.curve),passes(b.gaps.curve)),
    wdl:label(passes(a.gaps.wdl),passes(b.gaps.wdl)),
    swap:crossed?split(no,yes):null};
}
function continuous(rows,k){
  const numeric=rows.filter(r=>r.yes[k].cp!==null&&r.no[k].cp!==null);
  const sign=k==='best'?1:-1;
  const d=r=>sign*(r.yes[k].cp-r.no[k].cp);
  return {n:numeric.length,positive:count(numeric,r=>d(r)>0),equal:count(numeric,r=>d(r)===0),
    mean:mean(numeric,d),points:each(scales,v=>mean(rows,r=>sign*(r.yes[k][v]-r.no[k][v])))};
}
export function describe(rows){
  const n=rows.length;
  assert(rows.every(r=>r.crossed));
  const group=(keys,f)=>each(keys,k=>count(rows,r=>f(r)===k));
  const gates=group(['curve','wdl','both'],r=>r.no.gate);
  const swaps=group(['best','played','joint','either'],r=>r.swap.source);
  for(const g of [gates,swaps])assert.equal(count(Object.values(g),x=>x),n);
  return {n,gates,swaps,near:count(rows,r=>r.no.x>=.25-eps),
    bestCredit:count(rows,r=>r.swap.bestCredit),playedCredit:count(rows,r=>r.swap.playedCredit),
    best:continuous(rows,'best'),played:continuous(rows,'played')};
}
function aggregate(rows){
  const tally=k=>each(labels,l=>count(rows,r=>r[k]===l));
  return {n:rows.length,same:count(rows,r=>r.same),joint:tally('name'),wdl:tally('wdl'),curve:tally('curve'),
    crossing:each(['sf19Only','sf18Only'],l=>{
      const list=rows.filter(r=>r.name===l);
      return {total:describe(list),same:describe(list.filter(r=>r.same)),
        different:describe(list.filter(r=>!r.same))};
    })};
}
export function summarize(cases,proof,reference){
  const rows=proof.map((p,i)=>({...classify(p),...cases[i]}));
  const samples=each(Object.keys(reference.samples),key=>each(Object.keys(reference.samples[key]),b=>{
    const v=aggregate(rows.filter(r=>r.sample===key&&r.band===b));
    const base=reference.samples[key][b].total;
    assert.equal(v.n,base.n);assert.equal(v.joint.both,base.severe);
    for(const k of ['sf19Only','sf18Only'])assert.equal(v.joint[k],base[k]);
    return v;
  }));
  const total=aggregate(rows);
  assert.equal(total.joint.sf19Only,267);assert.equal(total.joint.sf18Only,9);
  return {total,samples,confirmed:aggregate(rows.filter(v=>v.confirmed)),
    unconfirmed:aggregate(rows.filter(v=>!v.confirmed))};
}
