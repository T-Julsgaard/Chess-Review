import assert from 'node:assert/strict';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {grid,screen} from '../E336-direction-risk/model.mjs';
import {each,train,forecast,shifts} from './actions.mjs';
import {project,crossfit,calibrate} from './thresholds.mjs';

const ratio=(x,n)=>n?x/n:null;
const groups=['general','under2000','generalBelow','lower','midLow','midHigh','upper','high'];
const policy=['plain','protected','plainGroups','plainStrict','groups','primary'];

// Compare the same players on every display baseline. A subgroup selected
// by an issued action is a diagnostic, never a population or causal effect.
export function displayAudit(rows,values){
  assert(rows.length===values.length);
  const bands={midLow:[1000,1400],midHigh:[1400,1800]};
  return each(Object.keys(bands),name=>{
    const [lo,hi]=bands[name];
    const members=rows.map(({y,weight},i)=>({y,weight,v:values[i]})).filter(r=>r.y>=lo&&r.y<hi);
    function paired(key,subset){
      let weighted=0,B=0,shipped=0,next=0;
      for(const {y,weight,v} of subset){
        assert(Number.isFinite(weight)&&weight>=1&&[v.B,v.shipped,v[key]].every(Number.isFinite));
        weighted+=weight;
        const error=x=>weight*Math.abs(grid(x)-y);
        B+=error(v.B);shipped+=error(v.shipped);next+=error(v[key]);
      }
      return {n:subset.length,weighted,B:ratio(B,weighted),shipped:ratio(shipped,weighted),
        next:ratio(next,weighted),gainB:ratio(B-next,weighted),gainShipped:ratio(shipped-next,weighted),
        noWorseB:weighted?next<=B:null,noWorseShipped:weighted?next<=shipped:null};
    }
    return each(['H',...policy],key=>{
      const all=paired(key,members);
      if(key==='H')return {all};
      const actions=each([0,...shifts],a=>paired(key,members.filter(({v})=>Math.round(v[key]-v.B)===a)));
      assert.equal(Object.values(actions).reduce((s,c)=>s+c.n,0),all.n);
      return {all,actions};
    });
  });
}

export function impact(rows){
  const shift=each([0,...shifts],()=>({n:0,weight:0}));
  const scales={raw:v=>v,shown:grid};
  const severity=each(Object.keys(scales),()=>({low:0,cases:0,total:0}));
  let cuts=0,cases=0,unsafeCount=0;
  for(const {base,next,y,weight} of rows){
    const d=Math.round(next-base);
    assert(Object.hasOwn(shift,d)&&Math.abs(next-base-d)<1e-8);
    shift[d].n++;
    shift[d].weight+=weight;
    if(d<0)cuts+=weight;
    if(unsafe(base,next,y)){cases+=weight;unsafeCount++;}
    for(const [key,f] of Object.entries(scales)){
      const b=f(base),c=f(next),s=severity[key];
      if(b<=f(y)){
        s.low+=weight;
        if(c<b){s.cases+=weight;s.total+=weight*(b-c);}
      }
    }
  }
  for(const s of Object.values(severity)){
    s.perLow=ratio(s.cases,s.low);
    s.meanHarm=ratio(s.total,s.cases);
  }
  return {shift,severity,unsafeCount,weightedUnsafe:cases,perCut:ratio(cases,cuts)};
}

function evaluate(rows,values,reps){
  assert(rows.length===values.length);
  const pairs=(key,ref='B')=>rows.map(({y,weight},i)=>({
    y,weight,base:values[i][ref],next:values[i][key]
  }));
  const tables=each(Object.keys(values[0]),k=>audit(pairs(k),reps));
  const checks=each(policy,k=>screen(tables[k],tables.H,false));
  const effects=each(policy,k=>impact(pairs(k)));
  const compare=(k,ref)=>audit(pairs(k,ref),reps);
  const added={
    penalty:compare('protected','plain'),
    penaltyWithConstraints:compare('primary','plainStrict'),
    groupConstraints:compare('groups','protected'),
    safety:compare('primary','groups')
  };
  return {tables,checks,effects,added,display:displayAudit(rows,values)};
}

export function evaluateCalibration(rows,reps=5000){
  const {parts,values}=crossfit(rows);
  const held=evaluate(rows,values,reps);
  const rules=calibrate(rows);
  const apparent=evaluate(rows,rows.map(r=>project(r,rules)),0);
  const optimism=each(policy,key=>each(groups,name=>{
    const a=apparent.tables[key][name],b=held.tables[key][name];
    return {gain:a.n?a.gain.gain-b.gain.gain:null,
      rawFurther:a.raw.sampled.further-b.raw.sampled.further,
      shownFurther:a.shown.sampled.further-b.shown.sampled.further};
  }));
  const selection=held.checks.primary.pass&&rules.protected.strict.rule&&
    apparent.checks.primary.pass?'primary':'B';
  return {parts,held,apparent,rules,optimism,selection};
}

export function develop(rows,H){
  const fit=rows.filter(r=>r.role==='fit'),cal=rows.filter(r=>r.role==='cal');
  assert.equal(fit.length,10445);
  assert.equal(fit.filter(r=>r.sample==='general').length,10000);
  assert.equal(cal.length,2317);
  assert.equal(rows.length,fit.length+cal.length);
  assert(Math.abs(cal.reduce((s,r)=>s+r.weight,0)-8000)<1e-6);
  const models=train(fit,H);
  const ratings=cal.map(r=>({
    role:r.role,sample:r.sample,y:r.y,weight:r.weight,...forecast(r,H,models)
  }));
  const results=evaluateCalibration(ratings);
  return {fit:{models,rules:results.rules,selection:results.selection},results};
}
