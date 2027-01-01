import assert from 'node:assert/strict';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {methods} from './repeat.mjs';

const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const sd=a=>{
  const avg=mean(a);
  return Math.sqrt(mean(a.map(v=>(v-avg)**2)));
};
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];

export function first(row){
  const values=row.values[0];
  assert(Object.keys(values).length===methods.length&&methods.every(k=>Number.isFinite(values[k])));
  return {y:row.y,v:values};
}

function three(row){
  return {y:row.y,v:each(methods,k=>mean(row.values.map(v=>v[k])))};
}

function variation(rows){
  const sample=rows.map(({values,ratings})=>{
    const variation=each(methods,k=>{
      const v=values.map(x=>x[k]);
      return {first:v[0],predicted:sd(v),error:sd(v.map((p,j)=>p-ratings[j]))};
    });
    return {variation,rating:sd(ratings)};
  });
  return {n:sample.length,rating:mean(sample.map(r=>r.rating)),...each(methods,k=>({
    between:sd(sample.map(r=>r.variation[k].first)),
    predicted:mean(sample.map(r=>r.variation[k].predicted)),
    error:mean(sample.map(r=>r.variation[k].error))
  }))};
}

export function paired(list,reps){
  const compare=(next,base)=>audit(list.map(({y,v})=>({weight:1,y,base:v[base],next:v[next]})),reps);
  return {vs:each(['B','shipped','independent','sham'],k=>compare('repeated',k)),
    original:each(['shipped','independent','sham'],k=>compare(k,'B'))};
}

function falseDisplays(rows){
  return each(['midLow','midHigh'],k=>{
    const group=rows.filter(r=>band(r.y)===k);
    assert(group.length);
    return {n:group.length,...each(methods,m=>group.filter(r=>display(r.v[m])<800).length)};
  });
}

export function screen(one,extras,spread,falseLow){
  const failures=[],unresolved=[];
  const gate=(ok,label)=>{if(!ok)failures.push(label);};
  const middle=['midLow','midHigh'];
  for(const k of bands.slice(0,5))if(one.vs.B[k].n<50)unresolved.push(k);
  for(const [k,t] of Object.entries(one.vs)){
    gate(t.under2000.gain.lower>0,'below 2000 vs '+k);
  }
  for(const k of ['B','shipped']){
    const t=one.vs[k];
    for(const g of ['general','under2000',...middle]){
      gate(t[g].gain.gain>=0,g+' raw vs '+k);
      gate(t[g].next.shownMae<=t[g].base.shownMae,g+' display vs '+k);
    }
    for(const g of middle){
      const x=falseLow[g];
      gate(100*(x.repeated-x[k])<=x.n,g+' false sub-800 vs '+k);
    }
    gate(t.upperAll.gain.gain>=-5,'1800+ vs '+k);
    for(const [g,target] of [['below',30],['lower',20]]){
      const q=t[g];
      gate(q.gain.lower>0,g+' lower limit vs '+k);
      gate(q.next.shownMae<=q.base.shownMae,g+' display vs '+k);
      if(k==='shipped'){
        gate(q.gain.gain>=target,g+' benchmark vs shipped');
        gate(Math.abs(q.next.bias)<Math.abs(q.base.bias),g+' bias vs shipped');
      }
    }
    for(const scale of ['raw','shown']){
      gate(t.general[scale].sampled.further===0,scale+' further vs '+k);
      for(const group of ['below','lower']){
        gate(extras[group].vs[k].general[scale].sampled.further===0,
          group+' targeted '+scale+' further vs '+k);
      }
    }
  }
  const v=spread.general;
  gate(v.repeated.between>=.95*v.B.between,'compressed first forecasts');
  for(const key of ['independent','sham'])gate(v.repeated.error<v[key].error,'error variation vs '+key);
  return {failures,unresolved,pass:!failures.length&&!unresolved.length};
}

export function evaluate({general,extras},reps=5000){
  assert(general.every(r=>r.sample==='general'));
  assert(extras.every(r=>['below','lower'].includes(r.sample)&&band(r.y)===r.sample));
  const gameOne=general.map(first),one=paired(gameOne,reps);
  const averaged=paired(general.map(three),reps);
  const transfer=each(['below','lower'],g=>paired(extras.filter(r=>r.sample===g).map(first),reps));
  const spread={general:variation(general),...each(bands,g=>variation(general.filter(r=>band(r.y)===g)))};
  const falseLow=falseDisplays(gameOne);
  return {one,averaged,transfer,spread,falseLow,screen:screen(one,transfer,spread,falseLow)};
}
