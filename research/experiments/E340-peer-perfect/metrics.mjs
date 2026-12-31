import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

export const headers=[600,900,1200,1500,1800,1950,2200,2500,3200];
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
export function summary(values,rating=null){
  const x=values.filter(v=>v!==null).sort((a,b)=>a-b);
  assert(x.every(v=>Number.isFinite(v)&&v===display(v)));
  const n=x.length;
  const stats={n,missing:values.length-n,min:x[0]??null,max:x.at(-1)??null,
    median:n?(x[Math.floor((n-1)/2)]+x[Math.floor(n/2)])/2:null};
  if(rating===null)return stats;
  const count=fn=>x.filter(fn).length;
  return {...stats,below:count(v=>v<rating),equal:count(v=>v===rating),
    above:count(v=>v>rating),large:count(v=>v>=rating+300)};
}
export function contrast(rows,header){
  const methods=['shipped','fiveSoft','fresh','rms'];
  const n=rows.length;
  for(const r of rows){
    for(const k of methods)assert(Object.hasOwn(r,k));
    assert([r.fiveSoft,r.fresh,r.rms].every(v=>(v===null)===(r.rms===null)));
    if(r.rms!==null)assert(r.shipped!==null);
  }
  const scores=each(methods,k=>summary(rows.map(r=>r[k]),header));
  const common=rows.filter(r=>r.rms!==null);
  const a=common.filter(r=>r.rms<r.fiveSoft).length;
  const b=common.filter(r=>r.rms>r.fiveSoft).length;
  return {scores,paired:{lower:a,same:common.length-a-b,higher:b,missing:n-common.length}};
}
export function aggregate(rows){
  const total=k=>rows.reduce((s,r)=>s+r[k],0);
  const moves=each(['shipped','base','direct'],k=>summary(rows.map(r=>display(r.strength[k]))));
  const quality=rows.map(r=>r.quality);
  const peers=each(headers,h=>contrast(rows.map(r=>r.headers[h]),h));
  return {lines:rows.length,histories:new Set(rows.map(r=>r.key)).size,decisions:total('n'),
    first:total('top'),perfect:quality.filter(q=>q===100).length,
    minimum:Math.min(...quality),maximum:Math.max(...quality),moves,peers};
}
