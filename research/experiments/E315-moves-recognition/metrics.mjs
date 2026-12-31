import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {band} from '../E294-decisive-mistakes/panel.mjs';
import {interval} from '../E311-sf19-peers/metrics.mjs';
import {exceptional} from '../E314-fresh-800/metrics.mjs';

const count=(rows,f)=>rows.filter(f).length;
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const estimates=['shipped','base','direct','guard'];
export function errors(rows){
  const n=rows.length,out={n};
  if(!n)return out;
  for(const k of estimates){
    const signed=rows.map(r=>r.values[k]-r.rating);
    assert(signed.every(Number.isFinite));
    const a=out[k]={mae:avg(signed.map(Math.abs)),bias:avg(signed),
      over:count(signed,e=>e>=300),under:count(signed,e=>e<=-300),
      below800:count(rows,r=>display(r.values[k])<800)};
    if(k==='shipped')continue;
    const gain=rows.map((r,i)=>Math.abs(r.values.shipped-r.rating)-Math.abs(signed[i]));
    const low=rows.filter(r=>r.values.shipped<=r.rating);
    const visible=rows.filter(r=>display(r.values.shipped)<=display(r.rating));
    const delta=r=>display(r.values[k])-display(r.values.shipped);
    Object.assign(a,{cuts:count(rows,r=>delta(r)<0),already:low.length,
      lowCuts:count(low,r=>r.values[k]<r.values.shipped),visible:visible.length,
      visibleCuts:count(visible,r=>delta(r)<0),visible100:count(visible,r=>delta(r)<=-100),
      crossing:count(rows,r=>r.values.shipped>r.rating&&r.values[k]<r.rating),
      hurt:count(gain,x=>x<0),hurt100:count(gain,x=>x<=-100),
      helped:count(gain,x=>x>0),gain:interval(gain)});
    if(k!=='base')a.vsBase=interval(rows.map((r,i)=>Math.abs(r.values.base-r.rating)-Math.abs(signed[i])));
  }
  return out;
}
export function strength(task,rows){
  const slices={all:rows};
  if(task==='D019'){
    slices.general=rows.filter(r=>r.general);
    for(const k of ['below','lower','midLow','midHigh','upper'])slices[k]=rows.filter(r=>band(r.rating)===k);
    assert.equal(slices.general.length,1200);
  }
  const scores=Object.fromEntries(Object.entries(slices).map(([k,a])=>[k,errors(a)]));
  const pass={};
  for(const k of ['direct','guard']){
    const s=scores.all,t=s[k];
    const safe=!t.lowCuts&&!t.visibleCuts;
    if(task==='D019'){
      const g=key=>scores[key][k].gain.gain;
      const middle=['midLow','midHigh'].every(key=>{
        const a=scores[key];
        return g(key)>=0&&a[k].below800-a.shipped.below800<=a.n*.01;
      });
      pass[k]={safe,middle,general:g('general')>=0,upper:g('upper')>=-5};
    }else{
      const threshold=task==='D020'?30:20;
      pass[k]={safe,gain:t.gain.gain>=threshold&&t.gain.lower>0,
        bias:Math.abs(t.bias)<Math.abs(s.shipped.bias)};
    }
  }
  return {scores,pass};
}
export const signals=[...estimates,'current','hard','smaller','percentile'];
export function flags(r,k){
  if(k==='percentile')return r.values[k]>=.90?1:r.values[k]<=.10?-1:0;
  const d=display(r.values[k])-display(r.rating);
  return d>=300?1:d<=-300?-1:0;
}
export const shown=(r,k)=>k==='percentile'?r.values[k]:display(r.values[k]);
export const order=([a,b],k)=>Math.sign(shown(a,k)-shown(b,k));
export function compare(pairs){
  const result={n:pairs.length,sameResult:count(pairs,([a,b])=>a.result===b.result)};
  for(const k of signals){
    const wins=count(pairs,p=>order(p,k)===1),ties=count(pairs,p=>order(p,k)===0);
    result[k]={wins,ties,rate:pairs.length?(wins+ties/2)/pairs.length:null,
      high:count(pairs,([a])=>flags(a,k)===1),low:count(pairs,([,b])=>flags(b,k)===-1),
      both:count(pairs,([a,b])=>flags(a,k)===1&&flags(b,k)===-1),
      opposite:count(pairs,([a,b])=>flags(a,k)===-1||flags(b,k)===1)};
  }
  return result;
}
const negative=r=>r.tactics.missed||r.tactics.offered;
const positive=r=>r.tactics.mate&&!negative(r);
export function first(group,good,bad,same=false){
  for(const a of group)if(good(a))for(const b of group)
    if(a!==b&&bad(b)&&(!same||a.result===b.result))return [a,b];
  return null;
}
export function performance(groups){
  const rows=groups.flat(),pairs=groups.map(contrast).filter(Boolean);
  const match=(...args)=>groups.map(g=>first(g,...args)).filter(Boolean);
  const mate=match(positive,negative);
  const material=match(r=>!r.tactics.adverse,r=>r.tactics.realized,true);
  return {games:rows.length,positive:count(rows,positive),negative:count(rows,negative),
    missed:count(rows,r=>r.tactics.missed),offered:count(rows,r=>r.tactics.offered),
    all:compare(pairs),exceptional:compare(pairs.filter(exceptional)),
    mate:compare(mate),mateSame:compare(match(positive,negative,true)),
    missedOnly:compare(match(positive,r=>r.tactics.missed)),
    material:compare(material)};
}
