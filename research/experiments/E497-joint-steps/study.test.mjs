import {test} from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {nested} from '../E493-step-benefit/steps.mjs';
import {path,decide,examples,target,fit,decompose} from './joint.mjs';
const a={B:1323,R:1101,H:900,y:1210,fraction:.3};
test('raw endpoints and every projected step survive rounding',()=>{
  for(const B of [1225,1274.9999])for(const R of [1075,1124.9999]){
    const p=path({B,R});
    assert.equal(p[0],B);assert.equal(p.at(-1),R);
    assert.deepEqual(p.map(display),[1250,1200,1150,1100]);
  }
  assert.deepEqual(path({B:1101,R:1100}),[1101,1100]);
  assert.deepEqual(path({B:1000,R:1100}),[1100]);
});
test('withholding the earlier cut prevents a later step even if later steps would help',()=>{
  const p=path(a);
  let calls=0;
  assert.equal(decide(a,950,()=>++calls===2?0:1),p[1]);
  assert.equal(calls,2);
  assert.equal(decide(a,950,()=>1),950);
  assert.equal(decide(a,a.R,()=>-1),a.B);
});
test('never erase earlier increases and distinguish raw-only decisions',()=>{
  const t={...a,B:1110};
  assert.equal(decide(t,1050,()=>-1),1110);
  assert.equal(decide(t,1050,()=>-1,true),1050);
  assert.equal(decide({...a,B:1000},1101,()=>{throw Error('no step');}),1101);
  assert.equal(decide({...a,B:1000},950,()=>{throw Error('no step');}),950);
});
test('normalized raw and displayed gains with appropriate penalty',()=>{
  assert.equal(target(1105,1100,1105,true),-2);
  assert.equal(target(1105,1100,1105,false),-1);
  assert.equal(target(1105,1100,1101,true),.6);
  assert.equal(target(1110,1060,1100,true),(-.6-2)/2);
  const x=examples({...a,fraction:null},'joint',2);
  assert.equal(x.reduce((s,t)=>s+t.weight,0),2);
  assert.deepEqual(x[0].x.slice(-3),[0,0,0]);
});
test('identify removed, retained and new unsafe changes and harmful raises',()=>{
  const rows=[
    {B:1200,R:1100,value:1200,y:1250},
    {B:1200,R:1100,value:1150,y:1250},
    {B:1100,R:1150,value:1050,y:1250},
    {B:1200,R:1100,value:1200,y:1000}
  ];
  const d=decompose(rows,true);
  assert.deepEqual([d.inherited,d.removed,d.added],[1,1,1]);
  assert.deepEqual(d.up,{changed:3,helped:2,hurt:1,gain:12.5});
  assert.deepEqual(d.down,{changed:1,helped:0,hurt:1,gain:-25});
});
function fixture(){
  const held=[],clock=[],deletions=[];
  for(let fold=0;fold<5;fold++)for(const y of [650,850,1200,1520,1960,2150,1180]){
    const timed=y!==1180;
    clock.push(timed);
    const B=y+100,H=y-50;
    const trial=i=>({rank:y+80+i,fraction:.3+i/20});
    const p=trial(0),q=trial(timed?3:0);
    held.push({B,H,y,fold,plain:p.rank,pace:q.rank,
      decision:{plain:{protected:p.fraction},pace:{protected:q.fraction}}});
    deletions.push([0,1,2,3,4].filter(k=>k!==fold).map(omitted=>
      ({omitted,plain:trial(omitted),pace:trial(omitted+(timed?3:0))})));
  }
  return {held,clock,deletions};
}

test('outer labels cannot affect joint models, with missing clocks falling back to plain',()=>{
  const a=fixture(),prev=nested(a),x=fit(a,prev.out);
  for(const [i,t] of a.held.entries()){
    if(!a.clock[i])assert.deepEqual(x.out.plain[i].values,x.out.pace[i].values);
    if(t.fold===3)t.y+=1;
  }
  const b=fit(a,nested(a).out);
  assert.deepEqual(x.proof[3],b.proof[3]);
  for(const key of ['plain','pace']){
    const forecasts=z=>z.out[key].filter(t=>t.fold===3).map(t=>t.values);
    assert.deepEqual(forecasts(x),forecasts(b));
  }
});
