import assert from 'node:assert/strict';
import {engineExpectedPoints,movesOnlyRating,contextualRating,ratingGameQuality} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

export function observe(packed,indices,moves){
  assert.equal(packed.length,moves.length);
  return indices.map(({ply,legal})=>{
    const a=packed[ply].map(decode);
    const top=a[0].bestmove===moves[ply];
    assert.equal(a.length,top?1:2);
    assert.equal(a.at(-1).bestmove,moves[ply]);
    const bestExpected=engineExpectedPoints(a[0].score);
    const played=engineExpectedPoints(a.at(-1).score);
    return {eligible:true,ply:ply+1,legalChoices:legal,top,bestExpected,played,
      loss:top?0:Math.max(0,bestExpected-played)};
  });
}
const drop=x=>x.bestExpected>=.35&&x.played<=.10;
function suffix(rows,max){
  let cut=rows.length;
  while(cut&&rows[cut-1].bestExpected<=max)cut--;
  const tail=rows.length-cut;
  const warn=tail>=3&&4*tail>=rows.length&&cut>0&&drop(rows[cut-1]);
  return {cut,tail,warn};
}
export function identify(rows){
  const first=rows.findIndex(drop),{cut,tail,warn}=suffix(rows,0);
  const approx=suffix(rows,.1);
  const zero=rows.filter(x=>x.bestExpected===0).length;
  return {n:rows.length,zero,first,recovered:first>=0&&rows.slice(first+1).some(x=>x.bestExpected>=.25),
    cut,tail,warn,approx:approx.warn};
}
export function measure(rows,e,rating,cal){
  const x=identify(rows);
  if(x.tail<3)return x;
  const a=rows.slice(0,x.cut);
  assert(rows.slice(x.cut).every(m=>m.loss===0));
  const q=ratingGameQuality(rows),before=ratingGameQuality(a);
  if(a.length)assert(Math.abs(q-(100-(100-before)*a.length/rows.length))<1e-8);
  const moves=r=>display(movesOnlyRating(r,cal.movesOnly[e].model));
  const context=(r,quality)=>{
    if(!r.length)return null;
    const c=contextualRating(rating,quality,r.length,cal.context.sf19.model);
    return c?.adjusted?display(c.rating):null;
  };
  x.moves={before:moves(a),after:moves(rows)};
  assert(Number.isFinite(x.moves.after));
  assert.equal(x.moves.before===null,a.length<10);
  if(e==='sf19')x.context={before:context(a,before),after:context(rows,q)};
  return x;
}
function effects(a,e,key){
  const pairs=a.map(g=>({...g[e][key],rating:g.rating}));
  const final=pairs.filter(r=>Number.isFinite(r.after));
  const ok=final.filter(r=>Number.isFinite(r.before));
  const changes=ok.map(r=>r.after-r.before).sort((a,b)=>a-b);
  return {n:a.length,valid:final.length,atOrAbove:final.filter(r=>r.after>=r.rating).length,
    comparable:ok.length,up:changes.filter(d=>d>0).length,up100:changes.filter(d=>d>=100).length,
    down100:changes.filter(d=>d<=-100).length,down:changes.filter(d=>d<0).length,
    crossed:ok.filter(r=>r.before<=r.rating&&r.after>r.rating).length,
    mean:ok.length?changes.reduce((s,n)=>s+n,0)/ok.length:null,
    median:ok.length?(changes[Math.floor((ok.length-1)/2)]+changes[Math.floor(ok.length/2)])/2:null};
}
function outcomes(a){
  return {games:a.length,players:new Set(a.map(r=>r.person)).size,
    wins:a.filter(r=>r.result===1).length,draws:a.filter(r=>r.result===.5).length};
}
export function report(a){
  const r={...outcomes(a)};
  for(const name of ['warn','approx']){
    const both=a.filter(g=>g.sf19[name]&&g.sf18[name]);
    const either=a.filter(g=>g.sf19[name]||g.sf18[name]);
    r[name]={both:outcomes(both),either:outcomes(either),different:either.length-both.length};
  }
  for(const e of ['sf19','sf18']){
    const dropped=a.filter(g=>g[e].first>=0);
    const out=r[e]={decisions:a.reduce((s,g)=>s+g[e].n,0),zero:a.reduce((s,g)=>s+g[e].zero,0),
      any:outcomes(a.filter(g=>g[e].zero>0)),dropped:outcomes(dropped),
      recovered:outcomes(dropped.filter(g=>g[e].recovered)),
      approx:outcomes(a.filter(g=>g[e].approx))};
    for(const name of ['tail','warn']){
      const subset=a.filter(g=>name==='tail'?g[e].tail>=3:g[e].warn);
      const enough=subset.filter(g=>g[e].cut>=10);
      const d=out[name]={...outcomes(subset),short:subset.length-enough.length,
        moves:effects(subset,e,'moves')};
      if(e==='sf19'){
        d.context=effects(subset,e,'context');
        d.long=effects(enough,e,'context');
      }
    }
  }
  return r;
}
