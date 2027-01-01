import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {fitFold,digest} from '../E404-pace-risk/risk.mjs';
import {paired} from '../E404-pace-risk/compare.mjs';
import {save,predict} from '../E405-july-pace/frozen.mjs';

export const protect=r=>display(r.B)<=display(r.y);
export const clip=v=>Math.max(0,Math.min(1,v));
export const each=(keys,f)=>Object.fromEntries(keys.map(k=>[k,f(k)]));
export const sum=(rows,f)=>rows.reduce((s,r)=>s+f(r),0);
export const count=(rows,f)=>sum(rows,r=>Number(f(r)));
export const names=['below','lower','midLow','midHigh','upper','high'];
export const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];

export function linear(model,values){
  const {beta,mean,sd,intercept}=model;
  let v=intercept;
  for(let i=0;i<beta.length;i++)v+=beta[i]*(sd[i]?(values[i]-mean[i])/sd[i]:0);
  assert(Number.isFinite(v));
  assert.equal(clip(v),predict(model,values));
  return v;
}

export function fitted(rows,k,reference){
  const old=fitFold(rows,k);
  assert.deepEqual(old.proof,reference);
  const train=rows.filter(r=>r.fold!==k);
  const direct=train.map(r=>({...r,delta:Number(protect(r))}));
  const full=save(train,202),pace=save(direct,202),plain=save(direct,190);
  assert.equal(full.proof,reference.pace);
  const predictions=rows.filter(r=>r.fold===k).map(({x,...r},i)=>{
    const prior=old.predictions[i];
    assert.equal(r.i,prior.i);
    const risks={full:linear(full.model,x),direct:linear(pace.model,x),plain:linear(plain.model,x)};
    assert.equal(clip(risks.full),prior.pace);
    assert.equal(protect(r),r.B<=r.y||display(r.B)<=r.y||display(r.B)===display(r.y));
    if(protect(r))assert(r.delta>=0);
    return {...r,...risks};
  });
  return {predictions,proof:{k,n:predictions.length,full:full.proof,direct:pace.proof,
    plain:plain.proof,held:digest(predictions)}};
}

export function adjust(r){
  if(clip(r.direct)>.05)return r.B;
  return clip(r.full)<=.05?r.H:Math.max(r.H,r.B-50);
}
export function diagnostics(held){
  function contrast(k){
    const inputs=held.map(r=>({...r,delta:protect(r)?1:-1,control:clip(r[k]),pace:clip(r.direct)}));
    const {brier,worse:order,close}=paired(inputs);
    return {brier,order,close};
  }
  const pace=contrast('plain'),target=contrast('full');
  const advance=pace.brier.lower>0&&pace.order.lower>0&&target.order.lower>0&&
    pace.order.support&&target.order.support;
  const byOutcome={
    protected:count(held,protect),
    overshoots:count(held,r=>!protect(r)&&r.delta>0),
    neutral:count(held,r=>!protect(r)&&r.delta===0),
    improved:count(held,r=>!protect(r)&&r.delta<0)
  };
  assert.equal(sum(Object.values(byOutcome),x=>x),held.length);
  return {byOutcome,pace,target,advance};
}

export function action(people,held,grid){
  const project=grid?display:x=>x;
  const forecasts=new Map(held.map(r=>[r.i,adjust(r)]));
  const before=r=>project(r.B),after=r=>project(forecasts.get(r.i)??r.B);
  const gain=(r,v)=>Math.abs(before(r)-r.y)-Math.abs(v-r.y);
  const cut=r=>after(r)<before(r);
  function group(rows){
    const n=rows.length;
    return {n,cuts:count(rows,cut),gain:sum(rows,r=>gain(r,after(r)))/n,
      required:Math.max(0,sum(rows,r=>gain(r,project(r.H)))/n/2),
      worse:count(rows,r=>gain(r,after(r))<0),further:count(rows,r=>cut(r)&&before(r)<=r.y),
      tie:grid?count(rows,r=>cut(r)&&before(r)===display(r.y)):null};
  }
  const groups={all:group(people),under2000:group(people.filter(r=>r.y<2000)),
    ...each(names,b=>group(people.filter(r=>band(r.y)===b)))};
  const retained=names.slice(0,2).every(b=>groups[b].gain>0&&groups[b].gain>=groups[b].required);
  const losses=['midLow','midHigh','upper','under2000','all'].filter(b=>groups[b].gain<0);
  const unsafe=!!(groups.all.further||groups.all.tie);
  const sparse=names.slice(0,5).filter(b=>groups[b].n<75);
  return {groups,retained,losses,unsafe,sparse,pass:retained&&!losses.length&&!unsafe&&!sparse.length};
}
