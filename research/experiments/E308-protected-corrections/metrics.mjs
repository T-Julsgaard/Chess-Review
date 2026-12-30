import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

const amount=150;
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const count=(rows,predicate)=>rows.filter(predicate).length;
export function signals({shipped,plain,strength},available){
  assert([shipped,plain].every(Number.isFinite));
  const q=available?Math.max(plain,strength):plain;
  assert(Number.isFinite(q));
  return {s:shipped,q,g:shipped-q};
}
const unsafe=(s,t,after)=>s<=t||Math.abs(after-t)>Math.abs(s-t);
export function fit(rows){
  const blocks=[];
  for(const {s,q,g,target:t} of rows){
    assert([s,q,g,t].every(Number.isFinite));
    if(unsafe(s,t,s-amount)||unsafe(display(s),display(t),display(s-amount)))blocks.push({q,g});
  }
  return {n:rows.length,blocks};
}
export function cut({n,blocks},{q,g}){
  assert([q,g].every(Number.isFinite));
  return n>0&&g>=amount&&!blocks.some(x=>x.q<=q+50&&x.g>=g-50)?amount:0;
}
export function bounds(rows){
  const protectedRows=rows.filter(x=>x.s<=x.target);
  return rows.map(({s,q,g,target})=>{
    const free=Math.min(amount,Math.max(0,s-target));
    const gap=protectedRows.some(x=>x.g>=g)?0:free;
    const both=protectedRows.some(x=>x.g>=g&&x.q<=q)?0:free;
    assert(0<=gap&&gap<=both&&both<=free);
    return {gap,both,free};
  });
}
export function heldOut(rows){
  const folds=Array.from({length:5},(_,k)=>fit(rows.filter(r=>r.fold!==k)));
  return rows.map(({q,g,fold})=>{
    assert(Number.isInteger(fold)&&fold>=0&&fold<5);
    return cut(folds[fold],{q,g});
  });
}
export function summarize(a){
  const n=a.length;
  assert(n);
  const old=a.map(x=>Math.abs(x.s-x.target)),after=a.map(x=>Math.abs(x.s-x.delta-x.target));
  const harms=after.map((x,i)=>Math.max(0,x-old[i]));
  const on=a.filter(x=>x.delta);
  const low=r=>r.s<=r.target,lowDisplay=r=>display(r.s)<=display(r.target);
  const moved=on.filter(x=>display(x.s)>display(x.s-x.delta));
  const both=mean(a.map(x=>x.upper.both));
  return {n,mae:mean(old),newMae:mean(after),gain:mean(old.map((x,i)=>x-after[i])),
    large:count(old,v=>v>=300),newLarge:count(after,v=>v>=300),
    cuts:on.length,low:count(a,low),loweredLow:count(on,low),
    visible:moved.length,visibleLow:count(a,lowDisplay),loweredVisibleLow:count(moved,lowDisplay),
    crossed:count(on,r=>!low(r)&&r.s-r.delta<r.target),
    crossedVisible:count(moved,r=>!lowDisplay(r)&&display(r.s-r.delta)<display(r.target)),
    helped:count(after,(v,i)=>v<old[i]),worse:count(harms,x=>x>0),
    worseVisible:count(moved,r=>Math.abs(display(r.s-r.delta)-display(r.target))>Math.abs(display(r.s)-display(r.target))),
    totalHarm:harms.reduce((s,v)=>s+v,0),maxHarm:Math.max(...harms),
    upper:{gap:mean(a.map(x=>x.upper.gap)),both,free:mean(a.map(x=>x.upper.free)),
      possible:count(a,x=>x.upper.both>0),below20:both<20}};
}
export function failures(groups,available){
  const f=[];
  const {all,general,below}=groups;
  if(all.loweredLow||all.loweredVisibleLow)f.push('protected');
  if(all.cuts<30)f.push('few cuts');
  if(all.gain<0||general.gain<0)f.push('average');
  if(available?below.gain<20:below.gain<=0)f.push('beginner');
  for(const [k,v] of Object.entries(groups))if(v.gain< -5)f.push('regression '+k);
  return f;
}
export function report(rows){
  const groups=['all','general','below','lower','midLow','midHigh','upper'];
  const out={};
  for(const route of ['available','plain']){
    const available=route==='available';
    const decisions={};
    const r=out[route]={};
    for(const e of ['sf19','sf18']){
      const xs=rows.map(({estimate,fold,general,stratum})=>({
        ...signals(estimate[e],available),target:estimate.rating,fold,general,stratum}));
      const changes=decisions[e]=heldOut(xs);
      const upper=bounds(xs);
      const rowsWithCuts=xs.map((x,i)=>({...x,delta:changes[i],upper:upper[i]}));
      const sample=Object.fromEntries(groups.map(k=>[k,summarize(rowsWithCuts.filter(x=>
        k==='all'||(k==='general'?x.general:x.stratum===k)))]));
      r[e]={groups:sample,failures:failures(sample,available)};
    }
    const a=decisions.sf19,b=decisions.sf18;
    r.disagreement={either:count(a,(v,i)=>v||b[i]),both:count(a,(v,i)=>v&&b[i]),different:count(a,(v,i)=>v!==b[i])};
  }
  out.pass=Object.values(out).every(r=>['sf19','sf18'].every(e=>!r[e].failures.length));
  return out;
}
