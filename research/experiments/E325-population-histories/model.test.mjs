import assert from 'node:assert/strict';
import test from 'node:test';
import {weights,examples,forecasts,predict,choose,develop,confirm} from './model.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';

const constant=constant=>({constant});
const pair={direct:constant(900),residual:constant(-60)};
const prior={plain:constant(920),weighted:pair};
function row(y,role='fit'){
  const single=[0,1,2].map(i=>({shipped:y+i+300,miss:Math.floor(10*i+2500/y)}));
  const singleRich=single.map(g=>({...g,tactic_missed:g.miss}));
  const plain={shipped:y+301,span:2};
  return {y,gameY:[y,y+2,y-2],role,sample:'general',weight:1,direct:[1300,1450,1250],
    x:{single,singleRich,plain,rich:{...plain,tactic_missed:1}}};
}
test('contemporary labels and weighted offsets use only the correct unit of training',()=>{
  const r=row(750);
  assert.deepEqual(examples(r,0,'single').map(x=>x.ratingTarget),[750,752,748]);
  assert.deepEqual(examples(r,1,'singleResidual').map(x=>x.ratingTarget),[-550,-698,-502]);
  assert.equal(examples(r,.25,'plain')[0].ratingTarget,750);
  assert.equal(examples(r,.25,'residual')[0].ratingTarget,750-4000/3);
  assert.equal(examples(r,.25,'rich')[0].weight,1);
  assert.equal(examples({...r,sample:'below'},.25,'singleRich')[2].weight,.25);
  assert.throws(()=>examples(row(900,'cal'),.25,'plain'));
});
test('one-game estimates and every gate are independent of later games and labels',()=>{
  const model={rich:constant(960),singleRich:constant(900),pairs:Object.fromEntries(weights.map(w=>[w,
    {...pair,plain:constant(940),single:constant(1000),singleResidual:constant(-200)}]))};
  const r=row(690);
  const a=forecasts(model,prior,r);
  r.direct=[1300,2000,1950];r.y=2010;r.gameY=[2010,2000,1990];
  for(const name of ['single','singleRich'])for(const i of [1,2])r.x[name][i].shipped=1990;
  r.x.plain.shipped=2000;r.x.rich.shipped=2000;
  const b=forecasts(model,prior,r);
  const rule={map:{intercept:40,slope:.95},thresholds:{0:200,0.25:50,1:100}};
  assert.deepEqual(a.one,b.one);
  assert.deepEqual(predict(a.one,rule),predict(b.one,rule));
  assert.notDeepEqual(a.three,b.three);
  assert.equal(predict(a.one,rule).gate_w0,1300);
  assert.equal(predict(a.one,rule).gate_w1,1100);
  assert.equal(predict(a.three,rule).e322Residual,4000/3-60);
});
test('rank ties, base fallback and missing confirmations are deterministic',()=>{
  const rows=Array.from({length:25},()=>[600,950,1200,1550,1900,2100]).flat();
  const a=audit(rows.map(y=>({base:y+100,next:y<1000?y:y+100,y,weight:1})));
  const b=audit(rows.map(y=>({base:y+100,next:y+100,y,weight:1})));
  assert.deepEqual(choose({residual_w0:a,direct_w0:a,e321:a}),{selected:'direct_w0',unrestricted:'direct_w0'});
  assert.equal(choose({direct_w0:b,e321:a}).selected,'base');
  assert.throws(()=>confirm([row(950,'test')],prior,{selection:{one:{selected:'base',unrestricted:'tactical'}}}),
    /Missing frozen selection/);
});
test('small synthetic run round-trips both locked paths independently of test labels',()=>{
  const rows=Array.from({length:30},(_,i)=>[620,900,1200,1600,1900,2200].map(y=>y+i)).flat();
  const a=develop(rows.flatMap(y=>[row(y),row(y,'cal')]),prior);
  const fit=JSON.parse(JSON.stringify(a.fit));
  const b=confirm(rows.map(y=>row(y+100,'test')),prior,fit);
  for(const k of ['one','three']){
    assert.deepEqual(b[k].selection,a.results[k].selection);
    assert.equal(b[k].tables.base.general.n,180);
    assert.equal(b[k].screens[b[k].selection.selected].pass,false);
    assert.equal(b[k].tables.tactical.general.gain.lower!==null,true);
  }
});
