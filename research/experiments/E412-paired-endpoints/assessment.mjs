import assert from 'node:assert/strict';
import {digest} from '../E404-pace-risk/risk.mjs';
import {prepare,measure} from '../E410-pace-ranges/ranges.mjs';
import {paired} from '../E410-pace-ranges/compare.mjs';
import {checked,bands,index} from './policy.mjs';

const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const controls=['clockFree','timed','neutral','matched'];

export function movement(rows){
  const sides={low:0,high:0,lowDistance:0,highDistance:0};
  for(const {a,b} of rows){
    if(!a.cover||b.cover)continue;
    const k=b.low?'low':'high';
    sides[k]++;
    sides[k+'Distance']+=(b.score-b.width)/20;
  }
  return sides;
}

export function evaluate(results){
  const failures=[],sparse=bands.filter(b=>results.timed[b].n<100),warnings=[];
  for(const b of bands)if(results.timed[b].candidate.cover<.85)failures.push(b+' coverage');
  for(const k of ['clockFree','timed']){
    const g=results[k];
    for(const b of bands.slice(0,2)){
      const c=g[b].changes;
      if(c.coverage.mean<=0||c.score.mean<=0)failures.push(k+' '+b+' beginner');
    }
    for(const b of bands.slice(2,4)){
      const c=g[b].changes;
      if(c.coverage.mean<0)failures.push(k+' '+b+' more misses');
      if(c.score.lower<0)failures.push(k+' '+b+' score');
      if(c.newPossible.count>c.resolvedPossible.count||c.newEntire.count)failures.push(k+' '+b+' suggestions');
      if(c.newMiss.count)warnings.push({k,b,n:c.newMiss.count});
    }
    for(const b of ['all','under2000'])if(g[b].changes.score.mean<0)failures.push(k+' '+b+' score');
  }
  for(const b of bands.slice(0,2))if(results.matched[b].changes.score.mean<=0)failures.push(b+' placement');
  return {failures,sparse,warnings,pass:!failures.length&&!sparse.length};
}

export function report(people,cache,prior){
  const {rows}=prepare(people,cache);
  assert.equal(digest(rows),prior.input);
  const fitted=[0,1,2,3,4].map(k=>checked(rows,k,prior.proof[k]));
  const forecasts=new Map(fitted.flatMap(f=>f.predictions.map(r=>[r.i,r])));
  assert.equal(forecasts.size,10000);
  const results=each(controls,key=>{
    const pairs=rows.map(r=>{
      const v=forecasts.get(r.i);
      return {y:r.y,supported:!!r.extra,a:measure(r,v[key]),b:measure(r,v.proposed)};
    });
    const groups=paired(pairs);
    for(const [b,g] of Object.entries(groups)){
      const subset=b==='all'?pairs:b==='under2000'?pairs.filter(r=>r.y<2000):pairs.filter(r=>bands[index(r.y)]===b);
      g.newMisses=movement(subset);
      assert.equal(g.newMisses.low+g.newMisses.high,g.changes.newMiss.count);
      if(key==='matched')assert.equal(g.control.width,g.candidate.width);
      if(['clockFree','timed'].includes(key)){
        const original=prior.groups[b][key==='clockFree'?'control':'candidate'];
        for(const m of ['width','score','cover','low','high','possible','entire'])assert.equal(g.control[m],original[m]);
      }
    }
    return groups;
  });
  return {input:prior.input,proof:fitted.map(f=>f.proof),results,checks:evaluate(results)};
}
