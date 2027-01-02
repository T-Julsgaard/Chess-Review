import {test} from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {extract} from '../E493-step-benefit/steps.mjs';
import {forecasts as reference} from '../E501-fixed-action/compare.mjs';
import {safe,inputs,decide,forecasts,prepare} from './safety.mjs';

function fixture(){
  const held=[],clock=[],deletions=[],data=[];
  for(let fold=0;fold<5;fold++)for(const a of [650,850,1200,1520,1960,2150,1180]){
    const timed=a!==1180;
    clock.push(timed);
    const B=a+180,H=a-50,y=a+(a===850?130:0);
    const trial=i=>({rank:a+80+i,fraction:.3+i/20});
    const p=trial(0),q=trial(timed?3:0);
    held.push({B,H,y,fold,plain:p.rank,pace:q.rank,
      decision:{plain:{protected:p.fraction},pace:{protected:q.fraction}}});
    deletions.push([0,1,2,3,4].filter(k=>k!==fold).map(omitted=>
      ({omitted,plain:trial(omitted),pace:trial(omitted+(timed?3:0))})));
    const x=[B,H,B-H,display(B),display(H),B-display(B),H-display(H),...Array(183).fill(a)];
    data.push({i:held.length*2,x,timing:timed?Array(12).fill(B):null});
  }
  const archive={held,clock,deletions};
  const prior=Object.fromEntries(['plain','pace'].map(key=>[key,held.map(({fold,H},i)=>
    ({...extract(archive,i,key,fold),values:{cost:H}}))]));
  return {data,archive,prior};
}

test('protection requires both scales and excludes matching rounded estimates',()=>{
  const t={R:1200,y:1175};
  assert(!safe(t,1150));
  assert(safe({...t,y:1174},1150));
  assert(!safe({...t,R:1177,y:1174},1126));
  assert(!safe({...t,y:1220},1150));
  assert.throws(()=>safe(t,1100));
});
test('exact cost boundary stays at rank',()=>{
  assert.equal(decide(2/3),false);
  assert.equal(decide(.667),true);
  assert.equal(decide(.5,1),false);
  assert.equal(decide(.51,1),true);
  assert.throws(()=>decide(NaN));
});
test('prediction features include actual step length and omit rating',()=>{
  const {data,archive}=fixture(),t=extract(archive,0,'pace',0);
  const a=inputs(data,t,t.R-45,'clock');
  assert.equal(a.length,30);
  assert.equal(a.at(-1),45);
  assert.deepEqual(a,inputs(data,{...t,y:1700},t.R-45,'clock'));
});
function trial(a){
  const prior=reference(a.data,a.archive,a.prior,'down').out;
  return {prior,...forecasts(a.data,a.archive,prior)};
}
test('outer label changes never affect same fold scores',()=>{
  const a=fixture(),before=trial(a);
  a.archive.held[0].y=1800;
  for(const key of ['plain','pace'])a.prior[key][0].y=1800;
  const after=trial(a);
  assert.deepEqual(before.proof[0],after.proof[0]);
  assert.notDeepEqual(before.proof[1],after.proof[1]);
  assert.equal(before.out.pace[0].p,after.out.pace[0].p);
  assert.deepEqual(before.out.pace[6],before.out.plain[6]);
});
test('matched controls preserve strict volume within clock and fold even with tied scores',()=>{
  const {prior,out}=trial(fixture());
  const rows=out.pace.map(t=>({...t,p:t.i%2?1:0,simple:.5}));
  const {enriched,names}=prepare(rows,prior.pace,'pace');
  for(const clock of [true,false])for(let f=0;f<5;f++){
    const c=enriched.filter(t=>t.clock===clock&&t.fold===f);
    for(const k of names)assert.equal(c.filter(t=>t.use[k]).length,c.filter(t=>t.use.strict).length);
  }
  assert.equal(enriched.filter(t=>t.use.original).length,35);
  assert.equal(enriched.filter(t=>t.use.strict).length,17);
});
test('full abstention is a valid result with empty matched controls',()=>{
  const {prior,out}=trial(fixture());
  const rows=out.plain.map(t=>({...t,p:.5}));
  const {enriched}=prepare(rows,prior.plain,'plain');
  assert(enriched.every(t=>!t.use.strict&&!t.use.equal&&!t.use.summary));
});
