import test from 'node:test';
import assert from 'node:assert/strict';
import {band,checked,learner,step,evidence,summary,order} from './logit.mjs';
import {protection} from './fit.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';

const move={options:[[1,0],[0,1]],played:0,ply:3};
const weights=[[1,-1],[0,0],[-1,1]];
const close=(a,b)=>assert(Math.abs(a-b)<1e-10);
test('fit folds are reproducible by ordinal, all three label boundaries are explicit',()=>{
  const keys=Array.from({length:50},(_,i)=>order(i));
  assert(keys.every((x,i)=>x===order(i)));
  assert.equal(new Set(keys.map(x=>x&1)).size,2);
  assert.deepEqual([799,999,1000,1799,1800,2499].map(band),[0,0,1,1,2,2]);
  assert.throws(()=>band(2500));assert.throws(()=>order(-1));
});
test('softmax update agrees with central finite differences including regularization',()=>{
  const w=[.3,-.4],d=1e-6;
  const obj=([a,b])=>a-Math.log(Math.exp(a)+Math.exp(b))-.01*(a*a+b*b);
  const approx=w.map((_,j)=>{
    const value=h=>obj(w.map((x,i)=>i===j?x+h:x));
    return (value(d)-value(-d))/(2*d);
  });
  const result=w.slice();
  step(result,move,.1,.02);
  result.forEach((v,i)=>close(v,w[i]+.1*approx[i]));
});
test('average only the last half including the middle step for odd-sized samples',()=>{
  for(const n of [1,2,3,7,10]){
    const p=learner(2,n),w=[0,0],observed=[];
    for(let i=0;i<n;i++){
      p.add(move);
      step(w,move,.12/Math.sqrt(1+i/2000),.0005);
      if(i>=Math.floor(n/2))observed.push(w.slice());
    }
    const fit=p.finish();
    fit.forEach((v,i)=>close(v,observed.reduce((s,r)=>s+r[i],0)/observed.length));
    assert(fit[0]>0);assert.throws(()=>p.add(move));
  }
  assert.throws(()=>learner(2,1).finish());
});
test('choice evidence uses a uniform denominator and ignores alternative ordering',()=>{
  const d=evidence(weights,[move]);
  assert.deepEqual(d,evidence(weights,[{...move,options:move.options.slice().reverse(),played:1}]));
  close(d.accum[1],0);close(d.accum[0],Math.log(2/(1+Math.exp(-2))));
  const e=evidence([[1000,0],[0,0],[-1000,0]],[move]);
  close(e.accum[0],Math.log(2));close(e.accum[2],Math.log(2)-1000);
  assert.equal(d.positive,1);
});
test('history summaries pool unequal games by decision and separate the opening',()=>{
  const a=evidence(weights,[move]);
  const b=evidence(weights,[move,{...move,played:1,ply:20}]);
  const x=summary([a,a,b]);
  assert.deepEqual(x,summary([b,a,a]));
  close(x.habitEarly,3*a.accum[0]/8);close(x.habitLate,b.late/6);
  close(x.habitNet,x.habitLM*4);
  assert.equal(x.habitShare,.75);assert.equal(x.habitCount,2);
  assert.equal(Object.keys(x).length,12);
});
test('invalid input or forced choice cannot enter the likelihood',()=>{
  for(const bad of [{played:2},{played:-1},{options:[[0,1]]},{options:[[1,1],[0,2]]},
    {options:[[0,0],[0,NaN]]},{options:[[0,0],[1]]},{options:[[0,0],['1',0]]}]){
    assert.throws(()=>checked({...move,...bad},2));
  }
});
test('a raw improvement can increase visible error and cross the observed target',()=>{
  const items=[{base:1274,next:1174,y:1223,weight:1},{base:1501,next:1500,y:1500,weight:1}];
  const scored=audit(items);
  assert.equal(scored.midLow.gain.gain,2);
  assert.equal(scored.midLow.next.shownMae-scored.midLow.base.shownMae,46);
  assert.equal(scored.midLow.shown.sampled.crossed,1);
  const shipped=audit(items.map(r=>({...r,next:r.y})));
  assert.deepEqual(protection(scored,shipped),['midLow displayed B','midLow mae shipped','midLow shownMae shipped']);
});
