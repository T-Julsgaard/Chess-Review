import assert from 'node:assert/strict';
import {contextPeers} from '../../../lib/public-scoring.js';
import {distribution,score} from '../E282-rating-models/peers.mjs';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {methods,fitted} from './model.mjs';

const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const count=(rows,f)=>rows.filter(f).length;
const value=(row,k)=>['moves','account'].includes(k)?row[k]:row[k].shown;
export function interval(values,comparisons=1){
  assert(values.length&&values.every(Number.isFinite));
  const draws=new Float64Array(20000),n=values.length;
  let seed=311;
  for(let i=0;i<draws.length;i++){
    let sum=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=values[Math.floor(seed/4294967296*n)];
    }
    draws[i]=sum/n;
  }
  draws.sort();
  const i=Math.floor(draws.length*.025/comparisons);
  return {gain:mean(values),lower:draws[i],upper:draws[draws.length-1-i]};
}
export function diagnostics(rows){
  const out={games:rows.length};
  for(const k of methods){
    const ranks=rows.map(r=>r[k].p).filter(Number.isFinite);
    const deciles=Array(10).fill(0);
    for(const p of ranks)deciles[Math.min(9,Math.floor(10*p))]++;
    const low=rows.filter(r=>r.shipped.shown<r.account);
    const tails=rows.filter(r=>r.q.trim);
    const delta=tails.map(r=>r[k].shown-r.prefix[k].shown);
    out[k]={supported:ranks.length,deciles,minEffective:rows.length?Math.min(...rows.map(r=>r[k].effective)):null,
      same:count(rows,r=>r[k].shown===r.account),
      up300:count(rows,r=>r[k].shown-r.shipped.shown>=300),
      down300:count(rows,r=>r[k].shown-r.shipped.shown<=-300),
      alreadyBelow:low.length,lowerAgain:count(low,r=>r[k].shown<r.shipped.shown),
      tails:tails.length,up100:count(delta,d=>d>=100),down100:count(delta,d=>d<=-100),
      samePrefix:count(delta,d=>d===0),meanShift:mean(delta)};
  }
  return out;
}
export function validation(rows,models){
  const later=rows.filter(r=>r.later);
  assert.equal(later.length,150);
  const report={sides:rows.length,later:later.length,loss:{},quality:{},distribution:diagnostics(rows)};
  const outcomes={};
  for(const k of ['account',...methods]){
    const scores=outcomes[k]=later.map(r=>score(k==='account'?r.rating:r[k].raw,r.later.opponent,r.later.outcome));
    report.loss[k]={logLoss:mean(scores.map(s=>s.logLoss)),brier:mean(scores.map(s=>s.brier))};
    if(fitted.includes(k)){
      const c=report.loss[k];
      c.pass=['account','shipped'].map(control=>{
        const ci=c[control]=interval(scores.map((s,i)=>outcomes[control][i].logLoss-s.logLoss));
        return ci.gain>=.01&&ci.lower>0&&c.brier<=report.loss[control].brier;
      }).every(Boolean);
    }
  }
  for(const k of fitted){
    const model={...models[k],peers:models[k].peers.slice().sort((a,b)=>a.quality-b.quality)};
    const equal=model.peers.map(()=>1),marginal=[],local=[],games=new Map();
    for(const r of rows){
      const quality=r.q[k], w=contextPeers(r.rating,model).normalized;
      const a=distribution(model.peers,equal,quality).crps,b=distribution(model.peers,w,quality).crps;
      marginal.push(a);local.push(b);
      if(!games.has(r.id))games.set(r.id,[]);
      games.get(r.id).push(a-b);
    }
    assert.equal(games.size,900);
    const ci=interval([...games.values()].map(g=>{assert.equal(g.length,2);return mean(g)}));
    report.quality[k]={marginal:mean(marginal),local:mean(local),...ci,
      pass:ci.lower>0&&ci.gain>=.05*mean(marginal)};
  }
  return report;
}
export function pairsReport(pairs,primary=false){
  const out={pairs:pairs.length},credits={};
  for(const k of ['account','moves',...methods]){
    const s=credits[k]=pairs.map(([a,b])=>{
      const d=value(a,k)-value(b,k);
      return d===0?.5:Number(d>0);
    });
    const row=out[k]={wins:count(s,v=>v===1),ties:count(s,v=>v===.5),rate:mean(s)};
    if(primary&&['accuracy','ending'].includes(k)){
      for(const ctrl of ['shipped','wdl'])row[ctrl]=interval(s.map((v,i)=>v-credits[ctrl][i]),4);
    }
  }
  return out;
}
export function checks(groups){
  const pairs=groups.map(contrast).filter(Boolean);
  assert.equal(pairs.length,1179);
  const all=pairsReport(pairs,true);
  const subsets={sameResult:pairsReport(pairs.filter(([a,b])=>a.result===b.result))};
  const screens={all:diagnostics(groups.flat())};
  for(const key of ['general','below','lower','midLow','midHigh','upper']){
    const selected=groups.filter(g=>key==='general'?g[0].general:g[0].stratum===key);
    subsets[key]=pairsReport(selected.map(contrast).filter(Boolean));
    screens[key]=diagnostics(selected.flat());
  }
  assert.equal(screens.general.shipped.tails,326);
  assert.equal(screens.general.shipped.up100,326);
  const decision={};
  for(const k of ['accuracy','ending']){
    const s=screens.all[k],c=screens.all.shipped;
    const blocked=Object.entries(subsets).filter(([,v])=>v.pairs>=30&&v[k].rate<v.shipped.rate-.02).map(([name])=>name);
    const rank=['shipped','wdl'].every(key=>all[k][key].gain>=.03&&all[k][key].lower>0);
    const tails=s.up100<=c.up100*.25&&s.down100<=s.tails*.10;
    const coverage=methods.every(key=>screens.all[key].supported===screens.all.games);
    const responsiveness=screens.general[k].same<=screens.general.shipped.same+.02*screens.general.games;
    decision[k]={rank,blocked,tails,coverage,responsiveness,pass:rank&&!blocked.length&&tails&&coverage&&responsiveness};
  }
  return {all,subsets,screens,decision};
}
