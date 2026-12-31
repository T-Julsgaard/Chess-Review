import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {interval} from '../E311-sf19-peers/metrics.mjs';
import {samples,subset,mean,quantile,intervals} from './model.mjs';

export function coverage(hits,n){
  if(!n)return {n:0,hits:0,rate:null,low:null,high:null};
  const rate=hits/n,z=1.96,d=1+z*z/n,mid=rate+z*z/(2*n);
  const half=z*Math.sqrt(rate*(1-rate)/n+z*z/(4*n*n));
  return {n,hits,rate,low:Math.max(0,(mid-half)/d),high:Math.min(1,(mid+half)/d)};
}
const count=(rows,fn)=>rows.filter(fn).length;
export function uncertainty(rows){
  const n=rows.length;
  const raw=coverage(count(rows,r=>r.y>=r.lo&&r.y<=r.hi),n);
  const show=rows.filter(r=>r.shown);
  function audit(a){
    const below=count(a,r=>r.y<r.lower),above=count(a,r=>r.y>r.upper);
    const widths=a.map(r=>r.upper-r.lower);
    return {...coverage(a.length-below-above,a.length),below,above,width:mean(widths),
      median:a.length?quantile(widths,.5):null,p90:a.length?quantile(widths,.9):null};
  }
  const all=audit(rows),shown=audit(show);
  const pass=shown.n>=100&&shown.n>=n/2&&shown.rate>=.85&&all.rate>=.85&&raw.rate>=.85&&all.width<=800;
  return {raw,all,shown,pass};
}
export function points(rows,key,control='plain'){
  const errors=rows.map(r=>r[key]-r.y);
  assert(errors.length&&errors.every(Number.isFinite));
  const result={bias:mean(errors),mae:mean(errors.map(Math.abs)),large:count(errors,e=>Math.abs(e)>=400),
    below800:count(rows,r=>display(r[key])<800)};
  if(key!==control){
    const gain=interval(rows.map((r,i)=>Math.abs(r[control]-r.y)-Math.abs(errors[i])));
    const cuts=f=>count(rows,r=>f(r[key])<f(r[control]));
    const further=f=>count(rows,r=>f(r[control])<=f(r.y)&&f(r[key])<f(r[control]));
    Object.assign(result,{gain,cuts:cuts(Number),visible:cuts(display),further:further(Number),
      furtherShown:further(display),belowBefore:count(rows,r=>r[control]<=r.y),
      helped:count(rows,r=>Math.abs(r[key]-r.y)<Math.abs(r[control]-r.y)),
      hurt:count(rows,r=>Math.abs(r[key]-r.y)>Math.abs(r[control]-r.y))});
  }
  return result;
}
export function evaluate(rows,model){
  const values=rows.map(r=>({...r,ranges:intervals(model,r)}));
  const scores={};
  for(const k of samples){
    const a=subset(values,k);
    const ranges=Object.fromEntries(['symmetric','local','conservative'].map(key=>
      [key,uncertainty(a.map(r=>({...r.ranges[key],y:r.y})))]));
    scores[k]={n:a.length,plain:points(a,'plain'),direct:points(a,'direct'),local:points(a,'local'),ranges};
  }
  const all=Object.values(scores);
  const pass={size:all.every(s=>s.n>=100),
    beginners:['below','lower'].every(k=>scores[k].local.gain.lower>0),
    noRegression:all.every(s=>s.local.gain.gain>=0),
    middle:['midLow','midHigh'].every(k=>scores[k].local.below800-scores[k].plain.below800<=scores[k].n*.01),
    protected:all.every(s=>!s.local.further&&!s.local.furtherShown),
    ranges:Object.fromEntries(['symmetric','local','conservative'].map(k=>[k,all.every(s=>s.ranges[k].pass)]))};
  return {people:rows.length,scores,pass};
}
