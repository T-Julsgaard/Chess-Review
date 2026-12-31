import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {band} from '../E294-decisive-mistakes/panel.mjs';
import {interval} from '../E311-sf19-peers/metrics.mjs';
import {errors} from '../E315-moves-recognition/metrics.mjs';

const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const deviation=(a,m)=>Math.sqrt(mean(a.map(v=>(v-m)**2)));
export function scale(rows){
  const x=rows.map(r=>r.values.direct),y=rows.map(r=>r.rating);
  const from=mean(x),to=mean(y);
  const factor=deviation(y,to)/deviation(x,from);
  assert(Number.isFinite(factor)&&factor>0);
  return {from,to,factor};
}
export function adjust(model,x){
  return model.to+(x-model.from)*model.factor;
}
export function summarize(group,n){
  assert(group.length===3&&[1,3].includes(n));
  const values={};
  for(const name of ['direct','base','shipped'])
    values[name]=mean(group.slice(0,n).map(r=>r.values[name]));
  return {values,rating:group[0].rating,general:group[0].general};
}
export function evaluate(rows,model){
  function sample(selected){
    assert(selected.length>0);
    // E315.errors calls the fourth entry guard. Rename it before reporting.
    const a=selected.map(r=>({...r,values:{...r.values,guard:adjust(model,r.values.direct)}}));
    const {guard:spread,...rest}=errors(a);
    const gain=a.map(({values:v,rating:y})=>Math.abs(v.direct-y)-Math.abs(v.guard-y));
    const count=f=>a.filter(({values:v,rating:y})=>f(v,y)).length;
    spread.vsDirect=interval(gain);
    spread.further=count((v,y)=>v.direct<=y&&v.guard<v.direct);
    spread.furtherShown=count((v,y)=>display(v.direct)<=display(y)&&display(v.guard)<display(v.direct));
    return {...rest,spread};
  }
  const scores={general:sample(rows.filter(r=>r.general))};
  for(const k of ['below','lower','midLow','midHigh','upper'])scores[k]=sample(rows.filter(r=>band(r.rating)===k));
  const g=k=>scores[k].spread.vsDirect.gain;
  const pass={beginners:g('below')>=30&&scores.below.spread.vsDirect.lower>0,
    general:g('general')>=0,lower:g('lower')>=0,upper:g('upper')>=-5,
    middle:['midLow','midHigh'].every(k=>g(k)>=0&&scores[k].spread.below800-scores[k].direct.below800<=scores[k].n*.01),
    protected:Object.values(scores).every(({spread:t})=>!t.lowCuts&&!t.visibleCuts&&!t.further&&!t.furtherShown)};
  return {scores,pass};
}
