import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ordered,distribution,label,calibrate,apply,cap,infer,prior,boost} from './model.mjs';
import {assess,auc,binary,evaluate,flagGate,history} from './metrics.mjs';
const a=[.1,.2,.6,.8],maps=a.map(()=>({intercept:0,slope:1}));
const constant=x=>({trees:a.map(()=>({constant:x})),maps});
const models={extra:constant(80),original:constant(45),constant:a};
const rich={shipped:900};

test('pool all crossing boundaries, clamp and conserve mass',()=>{
  assert.deepEqual(ordered([.9,.7,.3,.1]).map(x=>x.toFixed(1)),['0.5','0.5','0.5','0.5']);
  assert.deepEqual(ordered([-.2,.6,.4,1.2]),[0,.5,.5,1]);
  assert.throws(()=>ordered([0,NaN,0,0]));
  assert.throws(()=>distribution([.4,.2,.5,.7]));
  assert.equal(distribution([0,.5,.5,.5]).top,4);
  assert.equal(distribution([.65,.8,.9,1]).select,0);
  assert.equal(distribution(a).select,5);
  for(const x of [0,1,25,60,99,100]){
    for(const {mass} of Object.values(infer({...models,extra:constant(x)},rich))){
      assert(mass.every(v=>v>=0));assert(Math.abs(1-mass.reduce((s,v)=>s+v,0))<1e-12);
    }
  }
});
test('boundaries are strict and caps never raise an existing estimate',()=>{
  assert.deepEqual([799,800,999,1000,1399,1400,1799,1800].map(label),[0,1,1,2,2,3,3,4]);
  assert.equal(cap(1350,[.5,.51,.7,.8]),750);
  assert.equal(cap(1350,[.49,.5,.7,.8]),950);
  assert.equal(cap(690,[.5,.51,.7,.8]),690);
  assert.equal(cap(1300,[.1,.49,.5,.8]),1300);
});
test('keep calibration and fit disjoint even for empty classes',()=>{
  const rows=Array.from({length:50},(_,i)=>({role:'cal',sample:'general',raw:a,y:1200+i}));
  const q=apply(calibrate(rows),a);
  assert(q.every(Number.isFinite)&&q[0]<.1&&q[3]>.95);
  assert(prior(rows)[0]>0);
  assert.throws(()=>boost(rows));
  for(const bad of [{sample:'below'},{role:'fit'},{role:'test'}]){
    assert.throws(()=>calibrate([{...rows[0],...bad}]));
    assert.throws(()=>prior([{...rows[0],...bad}]));
  }
});
test('synthetic inference is independent of targets, identity and allocation flags',()=>{
  const trees=boost(Array.from({length:100},(_,i)=>({rich,role:'fit',y:700+i*5})));
  const fit={...models,extra:{trees,maps}};
  assert.deepEqual(infer(fit,rich),infer(fit,{...rich,role:'cal',rating:2800,focal:'fake',result:1}));
});
test('AUC ties, absent positives and empty alerts remain explicit',()=>{
  assert.equal(auc([1,0],[0,0]),.75);assert.equal(auc([],[0]),null);
  const x=binary([{y:800,c:a}],0,.5);
  assert.equal(x.precision.rate,null);assert.equal(x.recall.rate,null);assert.equal(x.falsePositive.rate,0);
});
test('extra cases never inflate general precision, alert gates or probability denominators',()=>{
  const rows=[700,900,1200,1550,2000].map(y=>({y,general:true,...distribution([.7,.8,.9,1])}));
  const result=assess([...rows,...Array(200).fill({...rows[0],general:false})],true);
  assert.equal(result.events[800].general.precision.rate,.2);
  assert.equal(result.events[800].sensitivity.n,201);
  assert.equal(result.general.full.n,5);
  assert.equal(result.matrix[0][0],201);
  assert.equal(flagGate(result.events[800],0).support,false);
  assert(!flagGate(result.events[800],0).middle);
});
test('three-game histories average cumulative scores and retain the opening target',()=>{
  const make=(rating,x)=>({rating,general:true,values:{direct:x,shipped:x},predictions:infer({...models,
    extra:constant(x)},rich)});
  const rows=[make(799,30),make(805,75),make(820,90)];
  assert.equal(history(rows,3).y,799);
  assert.equal(history(rows,3).sequence,65);
  assert(Math.abs(history(rows,3).predictions.extra.c[0]-.65)<1e-8);
  assert.equal(history([rows[0],null,null],1).predictions.extraRaw.c[0],.3);
});
test('selective matrix includes withheld players, raw and visible harm are measured',()=>{
  const rows=[700,900,1150,1599,2000].map(y=>({role:'test',sample:'general',rich,y,sequence:y}));
  const result=evaluate(rows,models);
  assert(result.classification.original.selective.every(a=>a[5]===1));
  assert.equal(result.estimates.general.adjusted.further,4);
  assert.equal(result.estimates.general.adjusted.furtherShown,4);
  assert(!result.pass.protected);
  assert.throws(()=>evaluate([{...rows[0],role:'fit'}],models));
});
