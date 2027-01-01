import assert from 'node:assert/strict';
import {contextualRating,ratingGameQuality} from '../../../lib/public-scoring.js';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {route,display} from '../E285-engine-performance/performance.mjs';
import {weight,soften} from '../E313-narrow-peers/model.mjs';
import {game,forecast} from '../E315-moves-recognition/model.mjs';
import {score,qualities} from '../E330-peer-quality/quality.mjs';
import {headers} from '../E340-peer-perfect/metrics.mjs';
import {arms,each,pair,get,assess,gap} from './choice.mjs';

const count=(rows,fn)=>rows.filter(fn).length;
const low=headers.filter(h=>h<2000);
const names=['current','fresh','rms'];
const directions={miss:['original','miss'],near:['original','near'],separation:['near','miss']};
export function soleLoss(rows){
  const last=rows.at(-1),d=100-last.quality;
  assert(rows.slice(0,-1).every(r=>r.top&&r.quality===100));
  const w=weight(last.bestExpected,.05);
  const W=rows.reduce((s,r)=>s+weight(r.bestExpected,.05),0);
  assert(W>0);
  return {fresh:100-d*w/W,rms:100-d*Math.sqrt(w/W),d,w,W};
}
function evaluate(context,r,move,pool){
  const {Chess,cache,models,cal,e315,e313,reference}=context;
  const best=get(cache,r,'nodes19'),played=get(cache,r,'nodes19',move);
  const line=[...r.history,move],board=new Chess();
  const packed=[...r.prefix,pair(best,played).map(x=>[x.bestmove,x.score.cp??null,x.score.mate??null,...(x.score.wdl??[])])];
  for(const [j,row] of packed.entries())verifyLegal(board,row.map(decode),line[j]);
  const [{moves,rich}]=game(Chess,line,'180+0',packed,models,[r.color]);
  const top=count(moves,m=>m.top);
  assert.equal(moves.length,20);
  assert.equal(top,move===r.original?20:19);
  assert.equal(moves.at(-1).ply,line.length);
  const q=qualities(moves),algebra=soleLoss(moves);
  assert(q);
  for(const k of ['fresh','rms'])assert(Math.abs(q[k]-algebra[k])<1e-8);
  const {shipped,direct}=forecast(e315,rich);
  assert([shipped,direct].every(Number.isFinite));
  const results=each(headers,h=>{
    const shippedPath=route(moves,'sf19',h,cal);
    const expected=score(moves,h,e313,cal,reference);
    assert.equal(shippedPath.moves,shipped);
    const peers=each(names,k=>{
      if(k!=='current'&&!expected)return null;
      const current=k==='current',quality=current?ratingGameQuality(moves):q[k];
      const result=contextualRating(h,quality,moves.length,pool[k]);
      if(!result?.adjusted){
        assert(current&&!expected&&shippedPath.method==='moves');
        assert.equal(shippedPath.value,shipped);
        return null;
      }
      const raw=current?result.rating:soften(h,result.rating);
      if(current){
        assert.equal(shippedPath.method,'context');
        assert.equal(shippedPath.value,raw);
      }
      if(expected)assert.equal(display(raw),expected[current?'shipped':k]);
      return {quality,percentile:result.percentile,before:result.rating,raw,shown:display(raw)};
    });
    return {...peers,fallback:shippedPath.method==='moves'?display(shippedPath.value):null};
  });
  return {top,shipped,direct,algebra,results};
}
export function measure(context,selected){
  const {cache,cal,reference}=context;
  const pool={current:cal.context.sf19.model,...each(['fresh','rms'],k=>({bandwidth:200,
    peers:reference.map(r=>({rating:r.rating,quality:r[k],weight:1}))}))};
  return selected.map(r=>{
    const scores={original:evaluate(context,r,r.original,pool)};
    const flags=each(arms,k=>{
      const {move}=r.choice[k];
      if(!move)return null;
      const check=(n,nodes=20000)=>{
        const original=get(cache,r,n,r.original,nodes),alternative=get(cache,r,n,move,nodes);
        if(nodes===160000)return gap(original,alternative);
        return assess(get(cache,r,n),original,alternative,cal.quality.outcome);
      };
      const a=check('nodes18'),b=check('nodes19'),u=check('nodes18',160000),v=check('nodes19',160000);
      const event=k==='miss'?'severe':'near',sensitivity=k==='miss'?'severe':'close';
      assert(a[event]);
      scores[k]=evaluate(context,r,move,pool);
      return {a,b,u,v,common:b[event],deep18:u[sensitivity],deep19:v[sensitivity]};
    });
    return {key:r.key,scenarios:r.scenarios,flags,scores,counts:each(arms,k=>r.choice[k].count)};
  });
}
function stats(arr){
  const n=arr.length,sorted=[...arr].sort((a,b)=>a-b);
  assert(sorted.every(Number.isFinite));
  if(!n)return {n:0,min:null,median:null,max:null};
  return {n,min:sorted[0],median:(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2,max:sorted[n-1]};
}
export function compare(pairs){
  const n=pairs.length;
  const raw=pairs.map(([a,b])=>a.raw-b.raw),grid=pairs.map(([a,b])=>a.shown-b.shown);
  const describe=d=>({...stats(d),decrease:count(d,x=>x>0),increase:count(d,x=>x<0),same:count(d,x=>x===0)});
  const ties={quality:0,percentile:0,conversion:0,softening:0,grid:0,raw:0};
  for(const [a,b] of pairs){
    if(a.shown!==b.shown)continue;
    if(a.raw!==b.raw)ties.grid++;
    else if(a.quality===undefined)ties.raw++;
    else if(a.quality===b.quality)ties.quality++;
    else if(a.percentile===b.percentile)ties.percentile++;
    else if(a.before===b.before)ties.conversion++;
    else ties.softening++;
  }
  assert.equal(Object.values(ties).reduce((a,b)=>a+b),count(grid,x=>x===0));
  return {n,raw:describe(raw),grid:describe(grid),ties};
}
function contrasts(list,k){
  const [a,b]=directions[k],rows=list.filter(r=>r.scores[a]&&r.scores[b]);
  const strength=each(['shipped','direct'],key=>compare(rows.map(r=>[a,b].map(arm=>{
    const raw=r.scores[arm][key];return {raw,shown:display(raw)};
  }))));
  const peers=each(headers,h=>each(names,name=>compare(
    rows.map(r=>[a,b].map(arm=>r.scores[arm].results[h][name])).filter(pair=>pair.every(Boolean)))));
  return {n:rows.length,...strength,peers};
}
function summarize(rows){
  const evidence=each(arms,k=>{
    const selected=rows.filter(r=>r.flags[k]),flags=selected.map(r=>r.flags[k]);
    return {eligible:stats(rows.map(r=>r.counts[k])),selected:flags.length,missing:rows.length-flags.length,
      common:count(flags,f=>f.common),deep18:count(flags,f=>f.deep18),deep19:count(flags,f=>f.deep19),
      deepBoth:count(flags,f=>f.deep18&&f.deep19),commonAndDeep:count(flags,f=>f.common&&f.deep18&&f.deep19),
      gaps:each(['a','b','u','v'],key=>each(['wdl','curve'],scale=>stats(flags.map(f=>f[key][scale]))))};
  });
  const absolute=each(['original',...arms],k=>{
    const s=rows.map(r=>r.scores[k]).filter(Boolean);
    return {n:s.length,first:stats(s.map(x=>x.top)),defect:stats(s.map(x=>x.algebra.d)),
      strength:each(['shipped','direct'],key=>({raw:stats(s.map(x=>x[key])),grid:stats(s.map(x=>display(x[key])))})),
      byHeader:each(headers,h=>{
        const values=s.map(r=>r.results[h]);
        return {fallback:stats(values.map(r=>r.fallback).filter(Number.isFinite)),
          ...each(names,name=>{
            const available=values.map(v=>v[name]).filter(Boolean);
            return {n:available.length,missing:s.length-available.length,
              ...each(['quality','percentile','before','raw','shown'],field=>stats(available.map(r=>r[field])))};
          })};
      })};
  });
  return {rows:rows.length,evidence,absolute,
    paired:each(Object.keys(directions),k=>contrasts(rows,k)),
    common:each(Object.keys(directions),k=>contrasts(rows.filter(r=>k==='separation'?
      r.flags.near?.common&&r.flags.miss?.common:r.flags[k]?.common),k))};
}
export function screen(a,missing){
  const all=a.paired.miss.peers[1500].rms,common=a.common.miss.peers[1500].rms;
  const sep=a.common.separation.peers[1500].rms;
  const support=Object.values(a.absolute).every(arm=>low.every(h=>names.every(k=>arm.byHeader[h][k].missing===0)));
  const checks={allRoots:missing===0?true:null,supported:support?true:null,
    misses:a.evidence.miss.selected>=18?true:null,severe:common.n>=18?true:null,
    visible:all.n>=18?all.grid.decrease/all.n>=.75:null,
    noIncrease:common.n>=18?common.raw.increase===0&&common.grid.increase===0:null,
    nearSeparation:sep.n>=6?sep.grid.decrease/sep.n>=.75:null};
  const failed=Object.keys(checks).filter(k=>checks[k]===false),unresolved=Object.keys(checks).filter(k=>checks[k]===null);
  return {checks,failed,unresolved,decision:unresolved.length?'unresolved':failed.length?'failed':'pass'};
}
export function report(rows,missing){
  const distinct=summarize(rows);
  const all=rows.flatMap(r=>r.scenarios.map(()=>r));
  const weighted=summarize(all);
  assert.equal(weighted.rows+missing.length,24);
  return {prefixes:rows.map(r=>({key:r.key,scenarios:r.scenarios})),missing,
    distinct,scenarios:weighted,screen:screen(distinct,missing.length)};
}
