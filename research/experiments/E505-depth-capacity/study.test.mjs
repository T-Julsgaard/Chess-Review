import {test} from 'node:test';
import assert from 'node:assert/strict';
import {each,bands} from '../E386-order-scale/order.mjs';
import {first,gain} from '../E501-fixed-action/compare.mjs';
import {safe} from '../E503-first-step-safety/safety.mjs';
import {profile,capacity,tagged,baseline} from './depth.mjs';

const data=[{x:[0,0,0,0,0,0,0,180,0]}];
function example(y,extra={}){
  const t={i:0,R:1200,B:1260,H:900,n:6,y,p:.6,simple:.5,clock:true,
    pred:{summary:.5,clock:.6},use:{original:true},fraction:.2,...extra};
  const v=first(t,'down');
  return profile({...t,v,grid:gain(t,v,true),raw:gain(t,v,false),safe:safe(t,v)},'pace',data);
}
const base=each(bands.slice(0,4),()=>({n:10,...each(['raw','grid'],()=>({gain:10,required:30}))}));

test('depth can stop in the middle or at the exact history endpoint',()=>{
  assert.equal(example(1050).choice.grid,150);
  assert.equal(example(650).choice.grid,300);
  assert.equal(example(1180).choice,null);
  assert(example(1180).safe===false&&!example(1180).low);
  assert(example(1200).low);
});
test('raw and display best can disagree, common witness is always a single depth',()=>{
  const t=example(1080,{R:1220,H:920});
  assert.deepEqual(t.limit,{grid:100,raw:130});
  assert.deepEqual(t.choice,{grid:90,raw:130,extra:false});
});
test('protecting R can still create an additional violation against B',()=>{
  const a=example(1008,{B:1000,R:1180,H:880});
  assert(a.safe&&a.choice.extra);
  assert.equal(capacity([a],'oracle',base,false).newFromB,1);
});
test('dominated safe choices can be separated by available correction and low forecasts',()=>{
  const a=example(700),b=example(1480,{R:1450,B:1500,H:1150,p:.9});
  assert.equal(tagged([a,b],'all',false)[0].blocked,1);
  assert.equal(tagged([a,b],'ordered',false)[0].blocked,0);
  assert.equal(tagged([a,b],'cell',false)[0].blocked,0);
});
test('relaxation ignores overshoot but still blocks already low starts',()=>{
  const a=example(700),b=example(1180,{p:.7});
  assert.equal(tagged([a,b],'pair',false)[0].blocked,1);
  assert.equal(tagged([a,b],'pair',true)[0].blocked,0);
  assert.equal(tagged([a,b,example(1400)],'pair',true)[0].blocked,1);
});
test('fixed full denominators count holds and require simultaneous beginner targets',()=>{
  const rows=[example(700),example(870)];
  const ok=capacity(rows,'oracle',base,false);
  assert(ok.retained&&ok.possible);
  assert.equal(ok.groups.lower.grid.witness,40);
  const x=capacity([rows[0]],'oracle',base,false);
  assert.equal(x.possible,false);
  assert.equal(x.groups.lower.grid.minimum,null);
  const denied=capacity([...rows,example(1400)],'pair',base,false);
  assert.equal(denied.groups.lower.grid.minimum,1);
  assert.equal(denied.groups.below.raw.intermediate,1);
  assert(!denied.retained);
});
test('baseline uses full archive, preserves inherited harms and rejects changed references',()=>{
  const held=[730,850,1220,1650].map(y=>({y,B:1000,H:800,pace:950}));
  const refs=each(['grid','raw'],()=>({groups:each(bands.slice(0,4),b=>({
    n:1,changes:{pace:{full:{gain:['below','lower'].includes(b)?50:-50}}},
    required:b==='below'?100:b==='lower'?50:0
  }))}));
  const r=baseline({held},'pace',refs);
  assert.equal(r.midLow.grid.further,1);
  refs.raw.groups.lower.required=49;
  assert.throws(()=>baseline({held},'pace',refs));
});
