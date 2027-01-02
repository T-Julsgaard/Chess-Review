import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,each} from '../E386-order-scale/order.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band} from '../E415-direction-costs/direction.mjs';
import {columns,objectives,opportunity} from '../E418-switch-benefit/switch.mjs';
import {solve,predict} from '../E418-switch-benefit/weighted.mjs';

const actions=[.25,.5,.75,1];
const value=(l,u,f)=>f===1?u:l+(u-l)*f;
const positive=x=>Math.max(0,x);
export function saving(B,R,y,l,u,f,protect){
  assert(l<u&&f>=0&&f<=1);
  const x=value(l,u,f);
  const norm=u-l+(display(u)-display(l));
  function term(D){
    const from=D(l),to=D(x);
    let gain=Math.abs(from-y)-Math.abs(to-y);
    if(protect)for(const ref of [D(B),D(R)]){
      if(ref<=y)gain+=(positive(ref-from)-positive(ref-to))/2;
    }
    return gain;
  }
  const normalized=(term(x=>x)+term(display))/norm;
  assert(normalized>=-1.00001&&normalized<=2.00001);
  return normalized;
}

export function fitLifts(training){
  const supported=training.filter(r=>r.timing),n=supported.length;
  const counts=each(bands,b=>supported.filter(r=>band(r.y)===b).length);
  assert(bands.every(b=>counts[b]>0));
  return each(models,key=>each(['rank','history'],stage=>{
    const candidates=supported.filter(r=>stage==='rank'?r[key]<r.B:opportunity(r,r[key]));
    assert(candidates.length);
    const data=candidates.map(r=>{
      const R=r[key],l=stage==='rank'?R:r.H,u=Math.max(r.B,R);
      const gap=(u-l+(display(u)-display(l)))/2;
      assert(gap>0);
      return {x:columns(r,R,key),B:r.B,R,l,u,gap,y:r.y};
    });
    return each(objectives,o=>{
      const protect=o==='protected';
      return actions.map(f=>{
        const examples=data.map(({x,B,R,y,l,u,gap})=>({
          x,weight:gap*(protect ? .5+n/(12*counts[band(y)]) : 1),
          target:saving(B,R,y,l,u,f,protect)
        }));
        return solve(examples,examples[0].x.length);
      });
    });
  }));
}

export function choose(scores){
  assert(scores.length===actions.length&&scores.every(Number.isFinite));
  let best=0,f=0;
  scores.forEach((v,i)=>{if(v>best){best=v;f=actions[i];}});
  return f;
}

export function lift(r,decision,trained){
  if(!r.timing)assert.equal(r.plain,r.pace);
  return each(models,key=>{
    const source=r.timing?key:'plain',R=r[key];
    const switched=decision[key].protected>0;
    const stage=switched?'history':'rank';
    if(switched)assert(opportunity(r,R));
    const l=switched?r.H:R,u=Math.max(r.B,R);
    if(l===u)return {natural:l,protected:l};
    const values=columns(r,R,source);
    return each(objectives,o=>{
      const scores=trained[source][stage][o].map(m=>predict(m,values));
      const v=value(l,u,choose(scores));
      assert(v>=l&&v<=u);
      return v;
    });
  });
}
