import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {examples} from '../E325-population-histories/model.mjs';
import {fold} from '../E380-tail-information/tails.mjs';
import {arms,prepare,grouping,boost} from './boost.mjs';

export const methods=['B','shipped',...arms];
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));

// The inference boundary contains one external score and one game vector.
// Neither later games nor the training-only grouping enter this function.
export function single(model,rich,B){
  const input={...rich,ref:B};
  assert(Number.isFinite(B)&&Number.isFinite(rich.shipped));
  const result={B,shipped:rich.shipped,...each(arms,k=>{
    assert.deepEqual(Object.keys(input),model[k].names);
    return B+estimate(model[k],{rich:input});
  })};
  assert(Object.values(result).every(Number.isFinite));
  return result;
}

export function partition(general,f){
  assert(Number.isInteger(f)&&f>=0&&f<5);
  const held=[],ids=[],fit=[];
  for(const [i,row] of general.entries()){
    assert(row.role==='fit'&&row.sample==='general');
    if(fold(i)===f){
      held.push(i);
      continue;
    }
    const games=examples(row,0,'singleResidual');
    assert.equal(games.length,3);
    ids.push(i);
    for(const g of games)fit.push(g);
  }
  assert(held.length&&fit.length===ids.length*3);
  assert.equal(held.length+ids.length,general.length);
  return {held,ids,fit};
}

export function parity(fit){
  const sample=fit.slice(0,300);
  assert.equal(sample.length,300);
  assert.deepEqual(boost(prepare(sample),null),fitWeighted(sample));
}

export function predictions(rows,done){
  const general=rows.filter(r=>r.sample==='general'),extra=rows.filter(r=>r.sample!=='general');
  assert(general.length===10000&&extra.length===445);
  const heldValues=Array(general.length),models=[],counts=[];
  const supplemental=extra.map(()=>[]);
  for(let f=0;f<5;f++){
    const {held,ids,fit}=partition(general,f);
    if(!f)parity(fit);
    const prepared=prepare(fit);
    assert.equal(prepared.names.length,119);
    const model=each(arms,k=>{
      const tree=boost(prepared,grouping(ids,k));
      console.log('Verified fold fit',f,k);
      return tree;
    });
    models.push(model);
    const saved=JSON.parse(JSON.stringify(model));
    function forecasts(r){
      return [0,1,2].map(j=>{
        const rich=r.x.single[j],B=r.direct[j];
        const values=single(model,rich,B);
        assert.deepEqual(values,single(saved,rich,B));
        return values;
      });
    }
    for(const i of held){
      assert(!heldValues[i]&&fold(i)===f);
      heldValues[i]=forecasts(general[i]);
    }
    for(const [i,r] of extra.entries())supplemental[i].push(forecasts(r));
    counts.push({f,fit:ids.length,held:held.length});
    done(f,counts.at(-1));
  }
  assert(!heldValues.includes(undefined));
  const transfer=supplemental.map(part=>combine(part));
  const label=(r,values)=>{
    assert.equal(r.gameY.length,3);assert.equal(r.gameY[0],r.y);
    return {sample:r.sample,y:r.y,ratings:r.gameY,values};
  };
  return {models,counts,general:general.map((r,i)=>label(r,heldValues[i])),
    extras:extra.map((r,i)=>label(r,transfer[i]))};
}

export function combine(part){
  assert(part.length===5&&part.every(a=>a.length===3));
  return [0,1,2].map(j=>each(methods,k=>{
    const values=part.map(x=>x[j][k]);
    assert(values.every(Number.isFinite));
    if(k==='B'||k==='shipped'){
      assert(values.every(v=>v===values[0]));
      return values[0];
    }
    return values.reduce((s,v)=>s+v,0)/5;
  }));
}
