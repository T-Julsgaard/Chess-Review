import assert from 'node:assert/strict';
import {interval} from '../E311-sf19-peers/metrics.mjs';
import {score} from '../E282-rating-models/peers.mjs';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {candidates,methods} from './model.mjs';

const count=(rows,p)=>rows.filter(p).length;
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const low=r=>r.shipped.shown<r.account;
const shift=(r,k)=>r[k].shown-r.shipped.shown;
const cut=(r,k)=>low(r)&&shift(r,k)<0;
const prior=r=>cut(r,'ending');
const unique=rows=>new Set(rows.map(r=>r.player)).size;
const ratings=['account','moves',...methods];
const value=(r,k)=>r[k]?.shown??r[k];
export function ranking(pairs,primary=false){
  const out={pairs:pairs.length},credits={};
  for(const k of ratings){
    const c=credits[k]=pairs.map(([a,b])=>.5+.5*Math.sign(value(a,k)-value(b,k)));
    const row=out[k]={rate:avg(c),ties:count(c,x=>x===.5),wins:count(c,x=>x===1)};
    if(primary&&candidates.includes(k)){
      for(const ctrl of ['shipped','wdl','ending','smooth'])row[ctrl]=interval(c.map((x,i)=>x-credits[ctrl][i]),['shipped','wdl'].includes(ctrl)?10:1);
    }
  }
  return out;
}
export function diagnostics(rows){
  const out={games:rows.length,players:unique(rows),below:count(rows,low),
    rawBelow:count(rows,r=>r.shipped.raw<r.rating),lowTotal:count(rows,r=>r.q.total<10),
    lowEffective:count(rows,r=>r.q.effective<10)};
  const tails=rows.filter(r=>r.q.trim);
  const other=rows.filter(r=>r.long&&!r.q.trim);
  for(const k of methods){
    const cuts=rows.filter(r=>cut(r,k));
    const s=out[k]={cuts:cuts.length,players:unique(cuts),
      rawCuts:count(rows,r=>r.shipped.raw<r.rating&&r[k].raw<r.shipped.raw),
      cut100:count(cuts,r=>shift(r,k)<=-100),cut300:count(cuts,r=>shift(r,k)<=-300),
      averageCut:avg(cuts.map(r=>-shift(r,k))),same:count(rows,r=>value(r,k)===r.account),
      up300:count(rows,r=>shift(r,k)>=300),down300:count(rows,r=>shift(r,k)<=-300),
      kept:count(cuts,prior),newCuts:count(cuts,r=>!prior(r)),resolved:count(rows,r=>prior(r)&&!cut(r,k)),
      aboveToBelow:count(rows,r=>r.shipped.shown>=r.account&&value(r,k)<r.account)};
    {
      const base=k.replace('Soft','');
      if(['five','ten','after','zero'].includes(base)){
        s.lowTotal=count(rows,r=>r.q[base+'Total']<10);
        s.lowEffective=count(rows,r=>r.q[base+'Effective']<10);
      }
      s.other=other.length;
      s.otherUp=count(other,r=>value(r,k)-value(r.prefix,k)>=100);
      s.otherDown=count(other,r=>value(r,k)-value(r.prefix,k)<=-100);
      const delta=tails.map(r=>value(r,k)-value(r.prefix,k));
      Object.assign(s,{tails:delta.length,changed:count(delta,d=>d!==0),up100:count(delta,d=>d>=100),
        down100:count(delta,d=>d<=-100)});
    }
  }
  return out;
}
export function laterOutcomes(rows){
  const later=rows.filter(r=>r.later);
  assert.equal(later.length,150);
  const out={n:later.length},values={};
  for(const k of ['account',...methods]){
    const s=values[k]=later.map(r=>score(k==='account'?r.rating:r[k].raw,r.later.opponent,r.later.outcome));
    const o=out[k]={logLoss:avg(s.map(x=>x.logLoss)),brier:avg(s.map(x=>x.brier))};
    if(candidates.includes(k)){
      o.pass=['account','shipped'].map(ctrl=>{
        const ci=o[ctrl]=interval(s.map((x,i)=>values[ctrl][i].logLoss-x.logLoss));
        return ci.gain>=.01&&ci.lower>0&&o.brier<=out[ctrl].brier;
      }).every(Boolean);
    }
  }
  return out;
}
export function report(groups){
  const rows=groups.flat(),pairs=groups.map(contrast).filter(Boolean);
  assert.equal(pairs.length,1179);
  const affected=rows.filter(prior),clean=pairs.map(p=>p[0]),worse=pairs.map(p=>p[1]);
  const screens={},ranks={all:ranking(pairs,true),
    sameResult:ranking(pairs.filter(([a,b])=>a.result===b.result)),
    recovering:ranking(pairs.filter(p=>p.some(r=>r.recovery))),
    affected:ranking(pairs.filter(p=>p.some(prior)))};
  for(const key of ['general','below','lower','midLow','midHigh','upper']){
    const selected=groups.filter(g=>key==='general'?g[0].general:g[0].stratum===key);
    ranks[key]=ranking(selected.map(contrast).filter(Boolean));
    screens[key]=diagnostics(selected.flat());
  }
  for(const [key,part] of Object.entries({all:rows,clean,worse,affected,
    strict:rows.filter(r=>r.q.trim),partial:rows.filter(r=>r.partial&&!r.q.trim),
    full:rows.filter(r=>!r.partial),recovery:rows.filter(r=>r.recovery)}))screens[key]=diagnostics(part);
  const chain=['ending','smooth','ten','five','fiveSoft','after','afterSoft'];
  const transitions=chain.slice(1).map((to,i)=>{
    const from=chain[i];
    return {from,to,added:count(rows,r=>cut(r,to)&&!cut(r,from)),removed:count(rows,r=>cut(r,from)&&!cut(r,to)),
      same:count(rows,r=>value(r,to)===value(r,from)),affectedSame:count(affected,r=>value(r,to)===value(r,from))};
  });
  const a=screens.all,h=a.ending;
  assert.deepEqual([a.players,a.below,a.accuracy.cuts,h.cuts,h.tails,h.changed,screens.below.below,
    screens.below.ending.cuts,ranks.all.ending.wins,ranks.all.ending.ties],[2215,2847,866,852,506,0,81,33,757,48]);
  const prefix={};
  for(const r of rows)for(const [k,v] of Object.entries(r.prefixChecks))prefix[k]=(prefix[k]??0)+v;
  assert.deepEqual([a.smooth.cuts,a.reduced.cuts,prefix.tested,prefix.ending],[757,525,55183,164]);
  const repeated={};
  for(const k of ratings)repeated[k]={
    identical:count(groups,g=>new Set(g.map(r=>value(r,k))).size===1),
    account:count(groups,g=>g.every(r=>value(r,k)===r.account)),
    high:count(rows,r=>value(r,k)>=r.account+300),
    low:count(rows,r=>value(r,k)<=r.account-300)
  };
  const decision={};
  for(const k of candidates){
    const s=a[k],g=screens.general;
    const blocked=['all','sameResult','general','below','lower','midLow','midHigh','upper'].filter(key=>{
      const r=ranks[key];
      return r.pairs>=30&&r[k].rate<Math.max(r.shipped.rate,r.ending.rate)-.02;
    });
    const pass={rank:['shipped','wdl'].every(ctrl=>{
      const ci=ranks.all[k][ctrl];
      return ci.gain>=.03&&ci.lower>0;
    }),subgroups:!blocked.length,stable:!prefix[k]&&!s.changed,
    responsive:g[k].same<=g.shipped.same+.02*g.games,
    fewer:s.cuts<=.75*h.cuts,severe:s.cut100<=h.cut100&&s.up300+s.down300<=h.up300+h.down300,
    beginners:screens.below[k].cuts<=33,other:s.otherUp<=a.smooth.otherUp};
    decision[k]={pass,blocked,recovered:ranks.all[k].rate>=ranks.all.ending.rate,near:ranks.all[k].rate>=ranks.all.ending.rate-.01,qualifies:Object.values(pass).every(Boolean),protected:s.cuts===0};
  }
  const paired={};
  for(const k of ['ending',...candidates]){
    const credit=([a,b],name)=>Math.sign(value(a,name)-value(b,name));
    const relevant=pairs.filter(p=>p.some(r=>cut(r,k)));
    paired[k]={either:relevant.length,both:count(relevant,p=>p.every(r=>cut(r,k))),
      improved:count(relevant,p=>credit(p,k)>credit(p,'shipped')),
      worse:count(relevant,p=>credit(p,k)<credit(p,'shipped')),
      reversed:count(relevant,p=>credit(p,k)<0&&credit(p,'shipped')>0),
      repaired:count(relevant,p=>credit(p,k)>0&&credit(p,'shipped')<0)};
  }
  return {ranks,screens,prefix,decision,transitions,paired,repeated};
}
