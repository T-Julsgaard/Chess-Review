import test from 'node:test';
import assert from 'node:assert/strict';
import {affine,group,ordered,probabilityMap,train,infer} from './model.mjs';
import {evaluation} from './metrics.mjs';

const games=(y=720)=>[1,2,3].map(at=>({
  role:'fit',sample:'general',focal:'x',at,opponent:'o'+at,weight:1,y:y+at-1,direct:1100+at,
  rich:{base:1230,shipped:900+at,second:.5,third:.2,steady:.1,repeatErrors:.4,
    errorRate:at*.2,longest:4,recoveries:0,after:0},
  tactics:{tactic_loose:at===2?0:.1,tactic_adverse:.3,tactic_major:0,tactic_missed:0,
    tactic_skipped:.3,tactic_mateAllow:0,tactic_mateMiss:0}
}));
const calibration=(raw,y,weight=1)=>({role:'cal',sample:'general',weight,raw,y});
const close=(a,b)=>assert(Math.abs(a-b)<1e-8);

test('one target per history, stable inputs with no label or reference prediction',()=>{
  const a=group(games());
  assert.equal(a.y,720);assert.equal(a.base,1102);assert.equal(a.shipped,902);
  assert.equal(a.x.rich.count_tactic_loose,2);
  assert.equal(a.x.rich.peak_tactic_loose,.1);
  close(a.x.plain.span_errorRate,.4);
  assert(!Object.keys(a.x.plain).some(k=>k.includes('tactic_')));
  const b=group(games(2100).map(g=>({...g,direct:900,weight:9})));
  assert.deepEqual(a.x,b.x);
  for(const name of ['rating','direct','outcome','weight','opponent','clockMean']){
    assert.throws(()=>group(games().map(g=>({...g,rich:{...g.rich,[name]:1}}))));
  }
});

test('reject incomplete, unordered, mixed or repeated histories',()=>{
  assert.throws(()=>group(games().slice(1)));
  assert.throws(()=>group(games().reverse()));
  for(const patch of [{role:'test'},{focal:'y'},{weight:3},{opponent:'o2'}]){
    const a=games();Object.assign(a[0],patch);assert.throws(()=>group(a));
  }
});

test('weighted maps agree with replication and reject other roles',()=>{
  const a=calibration(.8,700),b=calibration(.4,1200);
  for(const fit of [affine,rows=>probabilityMap(rows,800)]){
    const x=fit([a,{...b,weight:3}]),y=fit([a,b,b,b]);
    close(x.intercept,y.intercept);close(x.slope,y.slope);
    assert.throws(()=>fit([{...a,role:'fit'}]));
    assert.throws(()=>fit([{...a,sample:'below'}]));
    assert.throws(()=>fit([{...a,weight:0}]));
  }
  const m=probabilityMap([calibration(.5,600),calibration(.5,1100,2)],800);
  close(1/(1+Math.exp(-m.intercept)),1.5/4);
  close(probabilityMap([calibration(.01,600),calibration(.99,1500)],800).slope,0);
  assert.deepEqual(ordered(.7,.3),[.5,.5]);
  assert.deepEqual(ordered(.3,.7),[.3,.7]);
});

test('train only on fit, evaluate only on test, never mix supplements into prevalence',()=>{
  const fit=[group(games()),group(games(1580))];
  const cal=fit.map(r=>({...r,role:'cal'}));
  const test=fit.map(r=>({...r,role:'test'}));
  assert.throws(()=>train(test,cal));assert.throws(()=>train(fit,test));
  const model=train(fit,cal);
  assert.throws(()=>evaluation(cal,model));
  const p=infer(model,test[0].x,1102);
  assert(p.p800<=p.p1000&&Number.isFinite(p.raw.rich));
  const out=evaluation([...test,{...test[0],sample:'below',weight:0}],model);
  assert.equal(out.groups.general.alerts[800].prevalence,.5);
  assert.equal(out.matched.general.base.mae,out.tacticalAverage.general.base.mae);
  assert.equal(out.evidence.below.n,2);assert.equal(out.evidence.generalBelow.n,1);
  assert.equal(out.evidence.generalBelow.patterns.loose.recurrent,1);
});
