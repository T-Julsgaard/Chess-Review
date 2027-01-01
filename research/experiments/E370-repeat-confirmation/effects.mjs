import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {interval} from '../E297-longer-history/metrics.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const each=(a,f)=>Object.fromEntries(a.map(k=>[k,f(k)]));
const n=(a,f)=>a.filter(f).length;
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const gains=a=>a.length<2?{gain:avg(a),lower:null,upper:null}:interval(a);
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];

export function predict(direct,h){
  assert(direct.length===3&&h.length===2);
  assert([...direct,...h].every(Number.isFinite));
  const b=avg(direct),[a,l]=h;
  const gate=x=>display(x)<1000&&display(x)<display(b)?x:b;
  return {b,h:a,first:display(a)<1000,last:display(l)<1000,
    single:gate(a),joint:gate(Math.max(a,l))};
}

export function evaluate(r,shown){
  const f=shown?display:x=>x;
  const y=r.ratings[0],target=f(y);
  assert(Number.isInteger(y)&&y>0&&y<2500);
  assert.equal(typeof r.general,'boolean');
  const v=predict(r.direct.slice(0,3),r.h);
  const b=f(v.b),err=Math.abs(b-y);
  assert(v.single<=v.joint&&v.joint<=v.b);
  const score=k=>{
    const value=f(v[k]),delta=value-y,mae=Math.abs(delta);
    const cut=value<b,low=b<=target;
    const best=Math.min(v.b,Math.max(v[k],y));
    const ceiling=k==='h'?null:err-Math.abs(f(best)-y);
    const gain=err-mae;
    if(k!=='h'){
      assert(ceiling>=-1e-8&&ceiling>=gain-1e-8);
      assert.equal(cut,v[k]<v.b);
    }
    return {mae,bias:delta,gain,cut,further:cut&&low,hurt100:gain<=-100,
      newLow:y>=800&&b>=800&&value<800,ceiling};
  };
  const out=each(['h','single','joint'],score);
  assert(!out.joint.further||out.single.further);
  assert(out.joint.ceiling<=out.single.ceiling+1e-8);
  return {...out,err,bias:b-y,y,general:r.general,first:v.first,last:v.last};
}

function summary(rows,ci){
  assert(rows.length);
  const mean=f=>avg(rows.map(f));
  const uncertainty=f=>ci?gains(rows.map(f)):{gain:mean(f)};
  const both=n(rows,r=>r.first&&r.last),first=n(rows,r=>r.first),last=n(rows,r=>r.last);
  const controls=each(['h','single','joint'],k=>({
    mae:mean(r=>r[k].mae),bias:mean(r=>r[k].bias),
    gain:uncertainty(r=>r[k].gain),better:n(rows,r=>r[k].gain>0),worse:n(rows,r=>r[k].gain<0),
    cuts:n(rows,r=>r[k].cut),further:n(rows,r=>r[k].further),
    hurt100:n(rows,r=>r[k].hurt100),newLow:n(rows,r=>r[k].newLow),
    ceiling:k==='h'?null:mean(r=>r[k].ceiling)
  }));
  return {n:rows.length,general:n(rows,r=>r.general),baseline:{mae:mean(r=>r.err),bias:mean(r=>r.bias)},
    overlap:{firstOnly:first-both,lastOnly:last-both,both,neither:rows.length-first-last+both,
      rate:both/rows.length,product:(first/rows.length)*(last/rows.length)},
    ...controls,versusSingle:uncertainty(r=>r.joint.gain-r.single.gain),
    removedHelpful:n(rows,r=>r.single.gain>0&&!r.joint.cut),
    removedFurther:n(rows,r=>r.single.further&&!r.joint.further),
    overshot:n(rows,r=>r.joint.gain<0&&!r.joint.further)};
}

function table(input,shown){
  const rows=input.map(r=>evaluate(r,shown));
  const general=rows.filter(r=>r.general);
  const groups={general:summary(general,true),under2000:summary(general.filter(r=>r.y<2000),true),
    ...each(names,k=>summary(rows.filter(r=>band(r.y)===k),true))};
  const failures=[];
  for(const key of ['below','lower','under2000']){
    const {h,joint}=groups[key];
    if(!(joint.gain.lower>0))failures.push(key+' lower bound');
    if(key!=='under2000'&&joint.gain.gain<Math.max(0,h.gain.gain)/2)failures.push(key+' target');
  }
  for(const k of ['general','midLow','midHigh','upper','high']){
    if(groups[k].joint.gain.gain<0)failures.push(k+' average');
  }
  const enrolled=summary(rows,false);
  if(!enrolled.joint.cuts)failures.push('no changes');
  if(enrolled.joint.further)failures.push('further cuts');
  return {groups,failures,allActions:{cuts:enrolled.joint.cuts,further:enrolled.joint.further}};
}
export function report(rows){
  const raw=table(rows,false),shown=table(rows,true);
  const support=raw.groups.below.n>=75;
  const numerical=!raw.failures.length&&!shown.failures.length;
  return {raw,shown,screen:{support,numerical,pass:support&&numerical}};
}
