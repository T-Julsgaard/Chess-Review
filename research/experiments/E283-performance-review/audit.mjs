import assert from 'node:assert/strict';
import {mean,ratingStats} from '../E282-rating-models/metrics.mjs';
import {predict} from './candidate.mjs';
import './performance.js';
export function paired(rows,baseline,metric){
  const games=new Map();
  for(const r of rows){
    if(!games.has(r.id))games.set(r.id,[]);
    games.get(r.id).push(Math.abs(r[baseline]-r.rating)-Math.abs(r[metric]-r.rating));
  }
  const d=Array.from(games.values(),mean),n=d.length;
  assert.equal(2*n,rows.length);
  const a=new Float64Array(10000);
  let seed=283;
  for(let i=0;i<a.length;i++){
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      a[i]+=d[Math.floor(n*seed/4294967296)]/n;
    }
  }
  a.sort();
  return {games:n,gain:mean(d),lower:a[62],upper:a[9937]};
}
export function measures(rows,model){
  return rows.map(r=>{
    const full=predict(model,r),blank=predict(model,{...r,clock:null,complete:false});
    const partial=predict(model,{...r,clock:{...r.clock,pressure:null},complete:false});
    assert.equal(blank.value,partial.value);
    assert(Math.abs(full.value-blank.value)<=100+1e-10);
    const display=globalThis.E283.review({mode:'moves',scope:'lichess-blitz',decisions:r.n,
      equal:r.equal,first:r.first,contested:r.contested,value:full.value,timed:full.used});
    return {...r,full:full.value,blank:blank.value,partial:partial.value,used:full.used,
      delta:Math.abs(full.correction),display:display.reason||display.type};
  });
}
export function summary(rows){
  const result={games:new Set(rows.map(r=>r.id)).size,sides:rows.length};
  if(!rows.length)return result;
  result.display={};
  for(const r of rows)result.display[r.display]=(result.display[r.display]||0)+1;
  result.withTiming=rows.filter(r=>r.used).length;
  result.maxChange=Math.max(...rows.map(r=>r.delta));result.meanChange=mean(rows.map(r=>r.delta));
  for(const k of ['shipped','refit','previous','previousPlain','full','blank','partial']){
    result[k]=ratingStats(rows,r=>r[k]);
  }
  return result;
}
export function evaluate(rows,model,dev){
  const all=measures(rows,model);
  const ordinary=dev?all.filter(r=>r.stratum==='ordinary'):all;
  const result={ordinary:summary(ordinary),bands:{}};
  for(const [name,subset] of [
    ['lower',all.filter(r=>r.rating<1000)],['upper',all.filter(r=>r.rating>=2200)],
    ['elite',all.filter(r=>r.rating>=2500)],['short',ordinary.filter(r=>r.n<=14)],
    ['ordinaryUpper',ordinary.filter(r=>r.rating>=2200)],['ordinaryLower',ordinary.filter(r=>r.rating<1000)],
    ['ordinaryMiddle',ordinary.filter(r=>r.rating>=1000&&r.rating<2200)],
    ['enriched',all.filter(r=>r.stratum&&r.stratum!=='ordinary')]
  ])result.bands[name]=summary(subset);
  if(dev){
    assert.equal(result.ordinary.games,300);
    for(const mode of ['full','blank']){
      const test=paired(ordinary,'shipped',mode);
      const harms=[],unresolved=[];
      for(const band of ['lower','upper','short']){
        const b=result.bands[band];
        if(b.games<40)unresolved.push(band);
        else if(b[mode].mae>b.shipped.mae+15)harms.push(band);
      }
      const positiveDev=dev.ordinary[mode].mae<dev.ordinary.shipped.mae;
      result[mode]={...test,positiveDev,harms,unresolved,
        pass:test.gain>=25&&test.lower>0&&positiveDev&&!harms.length};
    }
  }
  return result;
}
