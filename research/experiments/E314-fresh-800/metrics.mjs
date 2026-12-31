import assert from 'node:assert/strict';
import {diagnostics} from '../E313-narrow-peers/metrics.mjs';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {interval} from '../E311-sf19-peers/metrics.mjs';

const displays=['moves','shipped','ending','accuracy','smooth','five','fiveSoft'];
const methods=['account',...displays,...displays.map(k=>k+'Raw'),'percentile'];
const sum=a=>a.reduce((s,v)=>s+v,0);
const count=(rows,p)=>rows.filter(p).length;
export function value(r,k){
  if(k==='movesRaw')return r.movesRaw;
  if(k.endsWith('Raw'))return r[k.slice(0,-3)].raw;
  return r[k]?.shown??r[k];
}
export function exceptional([a,b]){
  return b.tactics.rate-a.tactics.rate>=.1-1e-12&&a.tactics.adverse===0&&
    a.tactics.n>=20&&b.tactics.adverse>=2;
}
export function rank(pairs,primary=false){
  const n=pairs.length,out={n},scores={};
  for(const k of methods){
    const c=scores[k]=pairs.map(([a,b])=>{
      const x=value(a,k),y=value(b,k);
      assert(Number.isFinite(x)&&Number.isFinite(y));
      return .5+.5*Math.sign(x-y);
    });
    const wins=count(c,x=>x===1),ties=count(c,x=>x===.5);
    out[k]={wins,ties,losses:n-wins-ties,rate:n?sum(c)/n:null};
  }
  if(primary&&n){
    for(const ctrl of ['shipped','ending','five','fiveSoftRaw','percentile']){
      const delta=scores.fiveSoft.map((x,i)=>x-scores[ctrl][i]);
      out.fiveSoft[ctrl]={...interval(delta),better:count(delta,x=>x>0),worse:count(delta,x=>x<0),
        reversed:count(delta,x=>x===-1),repaired:count(delta,x=>x===1)};
    }
  }
  return out;
}
export function flag(r,k){
  const v=value(r,k);
  assert(Number.isFinite(v));
  if(k==='percentile')return v>=.9?1:v<=.1?-1:0;
  const delta=v-(k.endsWith('Raw')?r.rating:r.account);
  return delta>=300?1:delta<=-300?-1:0;
}
export function tails(pairs){
  const out={pairs:pairs.length};
  for(const k of methods.slice(1)){
    const a=pairs.map(([r])=>flag(r,k)),b=pairs.map(([,r])=>flag(r,k));
    out[k]={cleanHigh:count(a,x=>x===1),cleanLow:count(a,x=>x===-1),
      worseLow:count(b,x=>x===-1),worseHigh:count(b,x=>x===1),
      both:count(pairs,([x,y])=>flag(x,k)===1&&flag(y,k)===-1),
      either:count(pairs,([x,y])=>flag(x,k)===1||flag(y,k)===-1),
      opposite:count(pairs,([x,y])=>flag(x,k)===-1||flag(y,k)===1)};
  }
  return out;
}
export function gate(all,screen,prefix){
  const h=screen.ending,s=screen.fiveSoft;
  const claim=(key,margin)=>{
    if(all.n<250)return 'insufficient';
    const {lower,upper}=all.fiveSoft[key];
    return lower>margin?'pass':upper<margin?'fail':'unresolved';
  };
  return {vsHard:claim('ending',-.02),vsCurrent:claim('shipped',0),
    stable:!prefix.fiveSoft&&!s.changed,account:s.same<=screen.shipped.same+.02*screen.games,
    fewer:s.cuts<=.75*h.cuts,severe:s.cut100<=h.cut100&&s.up300+s.down300<=h.up300+h.down300};
}
// Count visible changes at the predeclared thresholds. No refit or new cutoffs.
export function visibility(rows,pairs){
  const out={};
  for(const [name,d] of [['upper',1],['lower',-1]]){
    const tail=rows.filter(r=>flag(r,'percentile')===d);
    const crosses=pairs.filter(([a,b])=>flag(d>0?a:b,'percentile')===d&&flag(d>0?b:a,'percentile')!==d);
    out[name]={games:tail.length,crosses:crosses.length};
    for(const k of ['shipped','ending','five','fiveSoft']){
      out[name][k]={visible:count(tail,r=>flag(r,k)===d),
        same:count(tail,r=>value(r,k)===r.account),
        tied:count(crosses,([a,b])=>value(a,k)===value(b,k)),
        reversed:count(crosses,([a,b])=>value(a,k)<value(b,k))};
    }
  }
  return out;
}
export function report(groups){
  const rows=groups.flat(),pairs=groups.map(contrast).filter(Boolean);
  const strong=pairs.filter(exceptional),ordinary=pairs.filter(p=>!exceptional(p));
  const strongRows=new Set(strong.flat());
  const ranks={all:rank(pairs,true),same:rank(pairs.filter(([a,b])=>a.result===b.result)),
    exceptional:rank(strong),ordinary:rank(ordinary)};
  const screen=diagnostics(rows),prefix={},frequency={};
  for(const r of rows)for(const [k,v] of Object.entries(r.prefixChecks))prefix[k]=(prefix[k]??0)+v;
  const a=rows.filter(r=>!strongRows.has(r));
  for(const k of methods.slice(1)){
    const match=r=>value(r,k)===(k.endsWith('Raw')?r.rating:r.account);
    const repeats=k==='percentile'?{}:{same:count(rows,match),
      identical:count(groups,g=>new Set(g.map(r=>value(r,k))).size===1),
      account:count(groups,g=>g.every(match))};
    frequency[k]={...repeats,
      high:count(rows,r=>flag(r,k)===1),low:count(rows,r=>flag(r,k)===-1),
      outsideHigh:count(a,r=>flag(r,k)===1),outsideLow:count(a,r=>flag(r,k)===-1)};
  }
  // All splits below are descriptive, with no change to the primary test.
  const composition={crossed:count(groups,g=>g.some(r=>r.rating<800||r.rating>=1000)),
    decisions:sum(rows.map(r=>r.tactics.n)),outside:rows.length-strongRows.size,
    byMonth:Object.fromEntries([...new Set(rows.map(r=>r.month))].sort().map(m=>[m,count(groups,g=>g[0].month===m)]))};
  const deciles=Array(10).fill(0);
  for(const r of rows)deciles[Math.min(9,Math.floor(r.percentile*10))]++;
  return {composition,visibility:visibility(rows,pairs),ranks,screen,prefix,frequency,deciles,strong:tails(strong),ordinary:tails(ordinary),
    interpretable:strong.length>=30,decision:gate(ranks.all,screen,prefix)};
}
