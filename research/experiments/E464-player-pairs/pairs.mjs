import assert from 'node:assert/strict';
import {exceptional} from '../E314-fresh-800/metrics.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {screen} from '../E460-combined-scores/blend.mjs';

const eps=1e-12;
const count=(rows,f)=>rows.filter(f).length;
const sum=(a,f)=>a.reduce((s,t)=>s+f(t),0);
const cohorts={all:()=>true,incomplete:p=>p.some(g=>g.unsupported),exceptional};
const keys=Object.keys(cohorts);
const main=['cal','general'];
const bands=['below','lower','midLow','midHigh'];
const gap=([a,b])=>b.tactics.rate-a.tactics.rate;
function direction([a,b],k){
  const x=a[k].shown,y=b[k].shown;
  assert(Number.isFinite(x)&&Number.isFinite(y));
  return Math.sign(x-y);
}

export function eligible(games){
  const selected=pairIndices(games).all;
  const pairs=[];
  let chosen=null;
  for(const [i,j] of [[0,1],[0,2],[1,2]]){
    const d=games[j].tactics.rate-games[i].tactics.rate;
    assert(Number.isFinite(d));
    if(Math.abs(d)<.05-eps)continue;
    const [a,b]=d>=0?[i,j]:[j,i];
    const pair=[games[a],games[b]];
    if(selected?.[0]===a&&selected[1]===b){
      assert(!chosen);
      chosen=pair;
    }
    pairs.push(pair);
  }
  assert.equal(!!selected,!!chosen);
  assert.equal(!!pairs.length,!!chosen);
  const rest=pairs.filter(p=>p!==chosen);
  if(chosen)assert(rest.every(p=>gap(p)<=gap(chosen)+eps));
  const tied=rest.filter(p=>Math.abs(gap(p)-gap(chosen))<=eps);
  return {chosen,pairs,rest,tied,smaller:rest.filter(p=>!tied.includes(p))};
}

export function cohort(players,key){
  const keep=cohorts[key];
  const chosen=players.filter(t=>t.chosen&&keep(t.chosen));
  const common=chosen.filter(t=>t.rest.length);
  const direct=players.map(t=>t.pairs.filter(keep)).filter(a=>a.length);
  const sets={selected:chosen.map(t=>[t.chosen]),expanded:chosen.map(t=>t.pairs),
    common:common.map(t=>[t.chosen]),remaining:common.map(t=>t.rest),direct};
  if(key==='all')for(const z of ['tied','smaller'])sets[z]=common.map(t=>t[z]).filter(a=>a.length);
  assert(direct.length>=chosen.length);
  assert.equal(sets.expanded.length,chosen.length);
  return sets;
}

// In twelfths of a point. Every history contributes up to three
// half-credit observations, so no fractional comparison is rounded.
export function units(pairs,k){
  assert(pairs.length>=1&&pairs.length<=3);
  return 6+sum(pairs,p=>direction(p,k))*(6/pairs.length);
}
export function summary(values,seed){
  const n=values.length;
  const delta=n?sum(values,v=>v)/(12*n):null;
  let ci=null;
  if(n>=40&&values.some(x=>x!==values[0])){
    const draws=new Float64Array(5000);
    for(let i=0;i<draws.length;i++){
      let total=0;
      for(let j=0;j<n;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        total+=values[Math.floor(seed/2**32*n)];
      }
      draws[i]=total/(12*n);
    }
    draws.sort();
    if(draws[124]<draws[4874])ci=[draws[124],draws[4874]];
  }
  return {n,delta,ci,better:count(values,x=>x>0),worse:count(values,x=>x<0)};
}
export function compare(sets,base,next,seed){
  const diffs={};
  const output=each(Object.keys(sets),key=>{
    const groups=sets[key],n=groups.length;
    const a=groups.map(p=>units(p,base)),b=groups.map(p=>units(p,next));
    const delta=b.map((x,i)=>x-a[i]);diffs[key]=delta;
    const mean=x=>n?sum(x,z=>z)/(12*n):null;
    return {pairs:sum(groups,p=>p.length),base:mean(a),adjusted:mean(b),...summary(delta,seed())};
  });
  assert.equal(diffs.remaining.length,diffs.common.length);
  output.difference=summary(diffs.remaining.map((v,i)=>v-diffs.common[i]),seed());
  output.overlap=sets.selected.length;
  return output;
}

export function diagnose(rows,profiles,pooled){
  let seed=464;
  const next=()=>seed++;
  const groups=each([...main,'supplement'],s=>each(s==='supplement'?bands.slice(0,2):bands,b=>{
    const players=rows.filter(p=>p.sample===s&&p.band===b).map(p=>{
      const t=eligible(p.games);
      assert.equal(!!p.pair,!!t.chosen);
      if(t.chosen){
        assert(p.pair.every((g,i)=>g===t.chosen[i]));
        assert.equal(exceptional(t.chosen),p.exceptional);
      }
      return t;
    });
    return {players:players.length,counts:each([0,1,2,3],n=>count(players,p=>p.pairs.length===n)),
      tied:count(players,p=>p.tied.length>0),sets:each(keys,k=>cohort(players,k))};
  }));
  const map=(o,f)=>each(Object.keys(o),k=>f(o[k],k));
  const population=map(groups,g=>map(g,({players,counts,tied})=>({players,counts,tied})));
  const methods=each(['peers','percentile'],profile=>{
    const peer=profile==='peers',base=peer?'rms':'before';
    const choices=peer?{full:'candidate',half:'peerHalf',pooled:'peerCombined'}:
      {full:'after',half:'rankHalf',pooled:'rankCombined'};
    return map(choices,(k,m)=>{
      const prior=m==='pooled'?pooled[profile].samples:profiles[profile].arms[m].result;
      const samples=map(groups,(g,s)=>map(g,(t,b)=>map(t.sets,(sets,z)=>{
        const result=compare(sets,base,k,next);
        const old=prior[s][b][z],chosen=result.selected;
        assert.equal(chosen.n,old.n);assert.equal(chosen.delta,old.delta);
        assert.equal(chosen.adjusted,(old.win+old.tie/2)/old.n);
        return result;
      })));
      const checks=each(main,s=>each(['selected','expanded'],view=>
        screen(map(samples[s],bands=>map(bands,t=>t[view])))));
      return {samples,checks};
    });
  });
  return {population,methods};
}
