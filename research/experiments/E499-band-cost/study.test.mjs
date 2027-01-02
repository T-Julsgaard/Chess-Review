import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nested} from '../E493-step-benefit/steps.mjs';
import {fit} from '../E497-joint-steps/joint.mjs';
import {options,target,choose,learn,reassign} from './cost.mjs';

const r={B:1350,R:1200,H:1050,y:1100,n:3,fraction:.4};
test('actions start from rank and preserve both raw endpoints',()=>{
  assert.deepEqual(options(r,'up').map(t=>t.value),[1250,1300,1350]);
  assert.deepEqual(options(r,'down').map(t=>t.value),[1150,1100,1050]);
  assert.deepEqual(options({...r,B:1199},'up'),[]);
  assert.deepEqual(options({...r,n:0,fraction:null},'down'),[]);
});
test('training doubles only intermediate losses on each scale',()=>{
  const up=options(r,'up')[0],down=options(r,'down')[0];
  assert.equal(target(r,up,'cost'),-2);
  assert.equal(target(r,up,'neutral'),-1);
  assert.equal(target(r,down,'cost'),1);
  assert.equal(target({...r,y:999},up,'cost'),-1);
  assert.equal(target({...r,y:1000},up,'cost'),-2);
  assert.equal(target({...r,y:1799},down,'cost'),-2);
  assert.equal(target({...r,y:1800},down,'cost'),-1);
});
test('raw only changes use raw normalization, with target on neither feature vector',()=>{
  const t={...r,B:1210};
  const u=options(t,'up')[0];
  assert.equal(u.gap,0);
  assert.equal(u.size,10);
  assert.equal(target(t,u,'cost'),-2);
  assert.deepEqual(u,options({...t,y:1500},'up')[0]);
  const v=options({...r,B:1230,y:1220},'up')[0];
  assert.equal(target({...r,y:1220},v,'cost'),(10-20)/80);
});
test('compare predicted point gains and break exact ties with no change first',()=>{
  const a=[...options(r,'down'),...options(r,'up')];
  assert.equal(choose(r,a,()=>0).value,1200);
  assert.equal(choose(r,a,()=>-.1).value,1200);
  assert.equal(choose(r,a,t=>50/t.size).value,1250);
  assert.equal(choose(r,a,t=>t.size===150?.4:.5).value,1350);
  assert.equal(choose(r,[{points:10,size:50,value:1150},{points:10,size:50,value:1250}]).value,1250);
});
test('exact reassignment preserves controls and separates self from group expectation',()=>{
  const a={fold:3,clock:true,R:1200,y:900,feasible:[1100,1200],values:{cost:1100}};
  const b={...a,y:1400,values:{cost:1200}};
  const m=reassign([a,b,{...b,fold:2},{...b,clock:false},{...b,feasible:[1150,1200]}],'cost').general;
  assert.equal(m.actual,20);assert.equal(m.expected,0);assert.equal(m.variable,2);
  assert.equal(m.harm,0);assert.equal(m.expectedHarm,50);
  assert.equal(m.movableChanged,1);assert(!m.supported);
  assert.throws(()=>reassign([{...a,feasible:[1200]}],'cost'));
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

test('outer labels do not change forecasts and missing clocks use the plain rule',()=>{
  const run=a=>learn(a,fit(a,nested(a).out).out);
  const a=fixture(),x=run(a);
  for(const [i,t] of a.held.entries()){
    if(!a.clock[i])assert.deepEqual(x.out.plain[i].values,x.out.pace[i].values);
    if(t.fold===3)t.y+=1;
  }
  const b=run(a);
  assert.deepEqual(x.proof[3],b.proof[3]);
  for(const key of ['plain','pace']){
    const forecasts=z=>z.out[key].filter(t=>t.fold===3).map(t=>t.values);
    assert.deepEqual(forecasts(x),forecasts(b));
  }
});
