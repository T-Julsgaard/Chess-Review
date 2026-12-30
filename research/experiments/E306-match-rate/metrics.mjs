import assert from 'node:assert/strict';
import {movesOnlyRating,contextualRating,ratingGameQuality} from '../../../lib/public-scoring.js';
import {display} from '../E285-engine-performance/performance.mjs';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {identify} from '../E302-zero-opportunity/metrics.mjs';
import {describe} from '../E305-rating-preview/summary.mjs';

export function measure(rows,e,recorded,cal){
  const n=rows.length;
  assert(n>=10&&rows.every(r=>r.eligible));
  const engine=e==='sf19'?'sf19lite':'nnue';
  const warning=identify(rows);
  const ratingMoves=rows.map(r=>({...r,engine:e}));
  function detail(value,method){
    assert(Number.isFinite(value));
    const side={complete:true,ratingMethod:method,decisions:n,ratingMoves,rating:value};
    const d=describe({side,recorded,requested:method,build:engine,peerSupported:true});
    assert.equal(d.first,rows.filter(r=>r.top).length);
    assert.equal(d.total,n);
    assert.equal(d.tail,warning.warn?warning.tail:0);
    assert.equal(d.estimate,warning.warn&&method==='context'?null:display(value));
    return d;
  }
  const raw=movesOnlyRating(rows,cal.movesOnly[e].model);
  const moves=detail(raw,'moves');
  const r={raw,moves:moves.estimate,rate:moves.first/n,warn:warning.warn,cut:warning.cut};
  if(e==='sf19'){
    const c=contextualRating(recorded,ratingGameQuality(rows),n,cal.context.sf19.model);
    assert(c.adjusted);
    r.context=display(c.rating);
    r.visible=detail(c.rating,'context').estimate!==null;
  }
  return r;
}

const gap=([a,b],e,key)=>a[e][key]-b[e][key];
export function direction(d){
  assert(Number.isFinite(d));
  return Math.abs(d)<1e-12?.5:Number(d>0);
}
export function interval(values){
  assert(values.length&&values.every(Number.isFinite));
  const draws=new Float64Array(20000),n=values.length;
  let seed=306;
  for(let i=0;i<draws.length;i++){
    let sum=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=values[Math.floor(seed/4294967296*n)];
    }
    draws[i]=sum/n;
  }
  draws.sort();
  const k=Math.floor(draws.length*.025/3);
  return {gain:values.reduce((a,b)=>a+b,0)/n,lower:draws[k],upper:draws[draws.length-1-k]};
}
export function order(pairs,e,key){
  const values=pairs.map(p=>gap(p,e,key));
  const wins=values.filter(d=>direction(d)===1).length;
  const ties=values.filter(d=>direction(d)===.5).length;
  const n=values.length;
  const r={wins,ties,reversals:n-wins-ties,score:n?(wins+.5*ties)/n:null};
  if(key==='rate')r.wideReversals=values.filter(d=>d<=-.1+1e-12).length;
  return r;
}
export function compare(pairs,primary=false){
  const out={pairs:pairs.length};
  for(const e of ['sf19','sf18']){
    const z=out[e]={rate:order(pairs,e,'rate')};
    for(const key of e==='sf19'?['moves','context']:['moves']){
      z[key]=order(pairs,e,key);
      if(primary){
        const ci=interval(pairs.map(p=>direction(gap(p,e,'rate'))-direction(gap(p,e,key))));
        assert(Math.abs(z.rate.score-z[key].score-ci.gain)<1e-12);
        z[key].rateMinusRating=ci;
      }
    }
  }
  for(const key of ['rate','moves']){
    out[key+'Opposite']=pairs.filter(p=>Math.abs(direction(gap(p,'sf19',key))-direction(gap(p,'sf18',key)))===1).length;
  }
  return out;
}
export function screen(rows){
  const withheld=rows.filter(r=>!r.sf19.visible);
  const count=f=>withheld.filter(f).length;
  const diff=r=>r.sf19.context-display(r.rating);
  return {games:rows.length,withheld:withheld.length,early:count(r=>r.sf19.cut<10),
    below:count(r=>diff(r)<0),equal:count(r=>diff(r)===0),above:count(r=>diff(r)>0),
    won:count(r=>r.result===1),drawn:count(r=>r.result===.5)};
}
export function report(groups,primary=false){
  const pairs=groups.map(contrast).filter(Boolean);
  return {players:groups.length,screen:screen(groups.flat()),all:compare(pairs,primary),
    sameResult:compare(pairs.filter(([a,b])=>a.result===b.result)),
    visible:compare(pairs.filter(([a,b])=>a.sf19.visible&&b.sf19.visible))};
}
