import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {coverage,points} from '../E317-beginner-intervals/metrics.mjs';
import {names,label,thresholds,cap,infer,distribution} from './model.mjs';

const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const count=(a,f)=>a.filter(f).length;
const by=(keys,f)=>Object.fromEntries(keys.map((k,i)=>[k,f(k,i)]));
export const curves=[.05,.10,.20,.35,.50,.70];
const methods=['shipped','sequence','constant','originalRaw','original','extraRaw','extra'];
export function auc(positive,negative){
  if(!positive.length||!negative.length)return null;
  let wins=0;
  for(const x of positive)for(const y of negative)wins+=x>y?1:x===y?.5:0;
  return wins/(positive.length*negative.length);
}
export function binary(rows,i,t){
  const pos=r=>r.y<thresholds[i],yes=r=>r.c[i]>=t;
  const tp=count(rows,r=>yes(r)&&pos(r)),n=count(rows,pos),alerts=count(rows,yes);
  return {precision:coverage(tp,alerts),recall:coverage(tp,n),falsePositive:coverage(alerts-tp,rows.length-n)};
}
function reliability(rows,score,hit){
  const result=[];
  for(let bin=0;bin<10;bin++){
    const a=rows.filter(r=>Math.min(9,Math.floor(10*score(r)))===bin);
    if(a.length)result.push({bin,n:a.length,mean:mean(a.map(score)),hits:count(a,hit)});
  }
  assert.equal(result.reduce((s,r)=>s+r.n,0),rows.length);
  return result;
}
function table(rows,k){
  return names.map((_,i)=>{
    const a=rows.filter(r=>label(r.y)===i),bins=Array(k==='select'?6:5).fill(0);
    for(const r of a)bins[r[k]]++;
    assert.equal(bins.reduce((s,v)=>s+v,0),a.length);
    return bins;
  });
}
function accuracy(rows){
  const full=coverage(count(rows,r=>label(r.y)===r.top),rows.length);
  const a=rows.filter(r=>r.select!==5);
  return {full,shown:coverage(count(a,r=>label(r.y)===r.select),a.length)};
}
const fraction=(rows,f)=>rows.length?count(rows,f)/rows.length:null;
export function assess(rows,probabilistic){
  const general=rows.filter(r=>r.general);
  const bands=names.map((_,i)=>rows.filter(r=>label(r.y)===i));
  const result={general:accuracy(general),matrix:table(rows,'top'),
    selective:table(rows,'select'),byBand:by(names,(_,i)=>accuracy(bands[i]))};
  const brier=[];
  result.events=by(thresholds,(t,i)=>{
    const values=a=>a.map(r=>r.c[i]);
    const pos=general.filter(r=>r.y<t),neg=general.filter(r=>r.y>=t);
    const out={general:binary(general,i,.5),conditional:by(names,(_,j)=>fraction(bands[j],r=>r.c[i]>=.5))};
    const target=rows.filter(r=>r.y<t);
    out.sensitivity=coverage(count(target,r=>r.c[i]>=.5),target.length);
    if(probabilistic){
      out.brier=mean(general.map(r=>(r.c[i]-Number(r.y<t))**2));brier.push(out.brier);
      out.generalAUC=auc(values(pos),values(neg));
      out.adjacentAUC=auc(values(bands[i]),values(bands[i+1]));
      out.reliability=reliability(general,r=>r.c[i],r=>r.y<t);
      if(i<2)out.curve=curves.map(cut=>({cut,...binary(general,i,cut),
        sensitivity:fraction(target,r=>r.c[i]>=cut),
        conditional:by(names,(_,j)=>fraction(bands[j],r=>r.c[i]>=cut))}));
    }
    return out;
  });
  if(probabilistic){
    result.meanBrier=mean(brier);
    result.logLoss=mean(general.map(r=>-Math.log(Math.max(1e-12,r.mass[label(r.y)]))));
    result.reliability=reliability(general,r=>r.confidence,r=>r.top===label(r.y));
  }
  return result;
}

export function flagGate(event,i){
  const p=event.general.precision;
  return {supportPossible:event.general.recall.n>=15,support:p.n>=30,precision:p.rate!==null&&p.rate>=.5,
    recall:event.sensitivity.rate>=.2&&(i!==1||event.conditional.lower>=.2),
    middle:['midLow','midHigh'].every(k=>Number.isFinite(event.conditional[k])&&event.conditional[k]<=.01)};
}

export function evaluate(test,models){
  return summarize(test.map(({y,role,sample,rich,sequence})=>{
    assert(role==='test');
    return {y,general:sample==='general',sequence,shipped:rich.shipped,predictions:infer(models,rich)};
  }));
}
export function history(group,n){
  assert(group.length===3&&[1,3].includes(n));
  const prefix=group.slice(0,n);
  const predictions=by(methods.slice(2),k=>distribution(thresholds.map((_,i)=>
    mean(prefix.map(r=>r.predictions[k].c[i])))));
  return {y:group[0].rating,general:group[0].general,predictions,
    sequence:mean(prefix.map(r=>r.values.direct)),shipped:mean(prefix.map(r=>r.values.shipped))};
}
export function summarize(source){
  const rows=source.map(({y,general,sequence,shipped,predictions})=>{
    for(const [k,v] of [['sequence',sequence],['shipped',shipped]]){
      const point=display(v);
      predictions[k]={top:label(point),select:label(point),c:thresholds.map(t=>Number(point<t))};
    }
    return {y,general,predictions,sequence,shipped,
      rawCap:cap(sequence,predictions.extraRaw.c),adjusted:cap(sequence,predictions.extra.c)};
  });
  const classification=by(methods,k=>assess(rows.map(r=>({y:r.y,general:r.general,...r.predictions[k]})),
    !['sequence','shipped'].includes(k)));
  const estimates=by(['general',...names],k=>{
    const a=rows.filter(r=>k==='general'?r.general:label(r.y)===names.indexOf(k));
    return {n:a.length,shipped:points(a,'shipped','shipped'),sequence:points(a,'sequence','sequence'),
      rawCap:points(a,'rawCap','sequence'),adjusted:points(a,'adjusted','sequence')};
  });
  const events=classification.extra.events;
  const all=Object.values(estimates);
  const pass={size:all.every(s=>s.n>=100),
    alerts:by([800,1000],(k,i)=>flagGate(events[k],i)),
    beginners:['below','lower'].every(k=>estimates[k].adjusted.gain.lower>0),
    noRegression:all.every(s=>s.adjusted.gain.gain>=0),
    protected:all.every(s=>s.adjusted.further===0&&s.adjusted.furtherShown===0)};
  return {n:rows.length,classification,estimates,pass};
}
