import assert from 'node:assert/strict';
import {audit} from './design.mjs';
import {infer} from './model.mjs';
import {band} from './panel.mjs';

const names=['below','lower','midLow','midHigh','upper'];
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const describe=rows=>{
  const n=rows.length;
  return {n,patterns:each(['adverse','loose','major','missed','skipped','mateAllow','mateMiss'],k=>{
    const counts=[0,0,0,0];
    for(const r of rows){
      const value=r.x.rich['count_tactic_'+k];
      assert(Number.isInteger(value)&&value>=0&&value<=3);counts[value]++;
    }
    return {counts,recurrent:n?(counts[2]+counts[3])/n:null};
  })};
};
export function summary(rows){
  return each(names,k=>rows.filter(r=>band(r.y)===k).length);
}

export function evidence(rows){
  return {...each(names,k=>describe(rows.filter(r=>band(r.y)===k))),
    generalBelow:describe(rows.filter(r=>r.weight>0&&r.y<800))};
}

export function evaluation(rows,model){
  assert(rows.length&&rows.every(r=>r.role==='test'));
  const predictions=rows.map(({x,base,shipped,weight,y})=>({
    y,weight,shipped,...infer(model,x,base)
  }));
  function compare(fn){
    return audit(predictions.map(r=>{
      const [base,plain,rich]=fn(r);
      return {base,plain,rich,weight:r.weight,y:r.y,p800:r.p800,p1000:r.p1000};
    }));
  }
  const main=compare(({raw:r})=>[r.base,r.plain,r.rich]);
  // Keep the paired effects in all contrasts. The same probabilities
  // and census weights apply, so store those just once.
  const secondary=fn=>{
    const a=compare(fn);
    const reduced=({base,plain,rich,richVsPlain})=>({base,plain,rich,richVsPlain});
    return each(['general',...names,'generalBelow','supplementBelow'],k=>reduced(a.groups[k]??a[k]));
  };
  return {
    ...main,repairs:predictions.filter(r=>r.repaired).length,
    matched:secondary(({raw:r})=>[r.single,r.plain,r.rich]),
    tacticalAverage:secondary(({raw:r})=>[r.single,r.singleRich,r.rich]),
    shipped:secondary(({raw:r,shipped})=>[shipped,r.base,r.rich]),
    scaled:secondary(({scaled:r})=>[r.base,r.plain,r.rich]),
    scaledMatched:secondary(({scaled:r})=>[r.single,r.plain,r.rich]),
    scaledTactical:secondary(({scaled:r})=>[r.single,r.singleRich,r.rich]),
    guarded:secondary(({raw:r,p800,p1000})=>[r.base,
      p800>=.5?Math.min(r.base,750):r.base,
      p800>=.5?Math.min(r.base,750):p1000>=.5?Math.min(r.base,950):r.base]),
    evidence:evidence(rows)
  };
}
