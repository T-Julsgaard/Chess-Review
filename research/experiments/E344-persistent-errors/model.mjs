import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {residualInput} from '../E322-weighted-histories/model.mjs';
import {grid,screen} from '../E336-direction-risk/model.mjs';
import {persistence} from './persistence.mjs';
import {crossfit,project,calibrate,primary} from './cells.mjs';

const each=(list,fn)=>Object.fromEntries(list.map(k=>[k,fn(k)]));
const point=(model,rich)=>estimate(model,{rich});
const ratio=(x,n)=>n?x/n:null;

export function predictors({x,q,direct}){
  const plain=residualInput({plain:x.plain,direct});
  const tactical=residualInput({plain:x.rich,direct});
  const persistent={...tactical,...persistence(x,q)};
  for(const [a,n] of [[plain,130],[tactical,181],[persistent,198]]){
    assert.equal(Object.keys(a).length,n);
    assert(Object.values(a).every(Number.isFinite));
  }
  return {plain,tactical,persistent};
}

function train(rows){
  const observations=rows.map((r,i)=>{
    assert(r.role==='fit'&&r.weight===1);
    const input=predictors(r);
    if(i===35)console.log('Verified 36 development inputs');
    return {...input,ratingTarget:r.y-input.plain.refMean};
  });
  const fit=key=>fitWeighted(observations.map(r=>({
    rich:r[key],split:'train',weight:1,ratingTarget:r.ratingTarget
  })));
  return {T:fit('tactical'),P:fit('persistent')};
}

export function predict(r,prior,trees){
  const {plain,tactical,persistent}=predictors(r),B=plain.refMean;
  return {B,H:point(prior.H,r.x.plain),shipped:plain.shipped,
    R:B+point(prior.R,plain),T:B+point(trees.T,tactical),P:B+point(trees.P,persistent)};
}

export function severity(rows){
  const answer={};
  for(const name of ['raw','shown']){
    const transform=name==='raw'?v=>v:grid;
    let low=0,harm=0,total=0;
    for(const {base,next,y,weight} of rows){
      if(!weight)continue;
      const b=transform(base),n=transform(next),t=transform(y);
      if(b<=t){
        low++;
        if(n<b){harm++;total+=b-n;}
      }
    }
    answer[name]={low,harm,total,perLow:ratio(harm,low),perHarm:ratio(total,harm)};
  }
  return answer;
}
function evaluate(rows,values,selected=null){
  const test=selected!==null;
  assert(rows.length===values.length&&rows.every(r=>r.role===(test?'test':'cal')));
  const keys=Object.keys(values[0]),harm={};
  const compare=(key,ref='B')=>{
    const paired=rows.map(({y,weight},i)=>({y,weight,base:values[i][ref],next:values[i][key]}));
    const result=audit(paired,5000);
    if(ref==='B'){
      harm[key]=severity(paired);
      for(const k of ['raw','shown'])assert.equal(harm[key][k].harm,result.general[k].sampled.further);
    }
    return result;
  };
  const tables=each(keys,k=>compare(k));
  const checks=each(keys,k=>{
    const c=screen(tables[k],tables.H,test);
    const tradeoff=!c.losses.length&&!c.beginnersMissed.length&&!c.missing.length&&!c.inactive;
    return {...c,tradeoff};
  });
  const selection=test?selected:checks[primary].pass?primary:'B';
  assert([primary,'B'].includes(selection));
  const added={tactical:compare('T','R'),persistence:compare('P','T'),partial:compare(primary,'P')};
  return {selection,primary,pass:selection===primary&&checks[primary].pass,checks,added,tables,harm};
}
function targets(rows,prior,trees){
  return rows.map(r=>({role:r.role,y:r.y,weight:r.weight,...predict(r,prior,trees)}));
}

export function develop(rows,prior,control){
  const fit=rows.filter(r=>r.role==='fit'),cal=rows.filter(r=>r.role==='cal');
  assert.equal(fit.length,10445);assert.equal(cal.length,2317);
  assert.equal(rows.length,fit.length+cal.length);
  const trees=train(fit),targetsCal=targets(cal,prior,trees);
  const {parts,values}=crossfit(targetsCal);
  const results=evaluate(cal,values);
  for(const k of Object.keys(results.tables.R)){
    const current=results.tables.R[k],saved=control[k];
    assert.equal(current.n,saved.n);
    assert.deepEqual(current.base,saved.base);
    assert.deepEqual(current.next,saved.next);
  }
  const rules=calibrate(targetsCal);
  const selection=results.selection;
  return {fit:{trees,rules,selection},results:{...results,rules,parts}};
}

export function confirm(rows,prior,fit){
  assert([primary,'B'].includes(fit.selection));
  assert(rows.every(r=>r.role==='test'&&r.weight===(r.sample==='general'?1:0)));
  const values=rows.map(r=>project(predict(r,prior,fit.trees),fit.rules));
  return evaluate(rows,values,fit.selection);
}
