import assert from 'node:assert/strict';
import {avg,quantile} from './strength.mjs';

const bin=value=>value<1200?'low':value<1600?'middle':value<2000?'high':'upper';
export function calibrate(validation,e){
  assert(validation.length&&validation.every(r=>r.role==='validation'&&r.y<2500));
  const width=a=>quantile(a.map(r=>Math.abs(r[e].base-r.y)),.8);
  const pooled=width(validation),bins={};
  for(const name of ['low','middle','high','upper']){
    const a=validation.filter(r=>bin(r[e].base)===name);
    bins[name]={n:a.length,half:a.length<50?pooled:width(a)};
  }
  return {pooled,bins};
}
export function check(rows,groups,e,labels){
  const validation=rows.filter(r=>r.role==='validation'&&r.y<2500);
  assert.equal(validation.length,1795);
  const model=calibrate(validation,e);
  const out={model};
  for(const kind of ['pooled','binned']){
    const data=groups.map(([r])=>{
      const prediction=r[e].strength;
      const half=kind==='pooled'?model.pooled:model.bins[bin(prediction)].half;
      return {band:r.band,hit:Number(Math.abs(prediction-r.rating)<=half),width:2*half};
    });
    function summary(a){
      if(!a.length)return {n:0};
      return {n:a.length,coverage:avg(a,r=>r.hit),medianWidth:quantile(a.map(r=>r.width),.5)};
    }
    const all=summary(data),bands=Object.fromEntries(labels.map(k=>[k,summary(data.filter(r=>r.band===k))]));
    const pass=all.coverage>=.75&&all.coverage<=.85&&all.medianWidth<=500&&
      Object.values(bands).every(s=>s.n>=30&&s.coverage>=.7);
    out[kind]={all,bands,pass};
  }
  return out;
}
