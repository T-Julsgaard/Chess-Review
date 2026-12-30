import assert from 'node:assert/strict';
import {pool,local} from '../E291-error-direction/context.mjs';
import {option} from '../E292-peer-confirmation/metrics.mjs';
import {flag} from '../E288-performance-tails/measure.mjs';
import {avg} from './strength.mjs';
import {lengthBand} from './performance.mjs';

// Cell means are drawn exclusively from the development reference.
// Apply each composition change to the same set of matched target games.
export function standardize(reference,target){
  const key=x=>Math.floor(x.y/100)+'-'+lengthBand(x.n);
  const cells=Map.groupBy(reference,key);
  const bands=Map.groupBy(reference,x=>Math.floor(x.y/100));
  const ok=target.filter(x=>cells.has(key(x)));
  if(!ok.length)return {n:target.length,matched:0};
  const cellRate=a=>avg(a,r=>Number(flag(r.peer)===-1));
  const full=cellRate(reference);
  const rating=avg(ok,r=>cellRate(bands.get(Math.floor(r.y/100))));
  const both=avg(ok,r=>cellRate(cells.get(key(r))));
  const actual=cellRate(ok);
  return {n:target.length,matched:ok.length,thin:ok.filter(r=>cells.get(key(r)).length<10).length,
    full,rating,both,actual,composition:both-full,residual:actual-both,
    observedMinusFifth:actual-.2,expectedMinusFifth:both-.2};
}
function rates(a){
  if(!a.length)return {n:0};
  const freq=(k,f)=>avg(a,r=>Number(flag(r[k])===f));
  return {n:a.length,rating:avg(a,r=>r.y),decisions:avg(a,r=>r.n),
    oldLow:freq('expanded',-1),low:freq('peer',-1),top:freq('peer',1)};
}
export function summarize(a){
  return {...rates(a),length:Object.fromEntries(['short','medium','long'].map(k=>[k,rates(a.filter(r=>lengthBand(r.n)===k))]))};
}
export function mix(rows,observed,e){
  const train=[],validation=[];
  for(const fold of [null,0,1,2,3,4]){
    // Hold out entire games from both reference sources. Ordinary
    // validation has never contributed to this reference.
    const peers=pool(rows.filter(r=>fold===null||r.fold!==fold),e,null);
    const score=local(peers,[option]);
    for(const r of rows){
      if(r.y>=1000||(r.role==='validation'?fold!==null:r.fold!==fold))continue;
      const x=r[e],n=Math.round(Math.expm1(x.stats.length));
      assert(n>=10);
      const [old,next]=score(r.y,x.stats,x.quality);
      (fold===null?validation:train).push({role:r.role,y:r.y,n,expanded:old.rank,peer:next.rank});
    }
  }
  assert.equal(train.length,924);assert.equal(validation.length,99);
  const fresh=observed.filter(r=>r.rating<1000).map(r=>({n:r.tactics.n,y:r.rating,
    expanded:r[e].expanded,peer:r[e].peer}));
  const each=(a,b,c)=>({
    reference:summarize(a),ordinary:summarize(b),test:summarize(c),
    matchedTest:standardize(a,c),matchedValidation:standardize(a,b),
    bySource:Object.fromEntries(['train','reference'].map(k=>[k,summarize(a.filter(r=>r.role===k))]))
  });
  const split=f=>each(...[train,validation,fresh].map(a=>a.filter(f)));
  return {all:split(()=>true),below:split(r=>r.y<800),lower:split(r=>r.y>=800)};
}
