import test from 'node:test';
import assert from 'node:assert/strict';
import {gradual,weight,displays} from './model.mjs';
import {diagnostics} from './metrics.mjs';
import {cross} from './tactics.mjs';
import {measures} from '../E311-sf19-peers/model.mjs';

const move=(quality,bestExpected,played=bestExpected)=>({eligible:true,quality,bestExpected,played,loss:bestExpected-played});
test('opportunity saturates and gradually recovers',()=>{
  assert.equal(weight(0),0);
  assert(weight(.0005)>0&&weight(.0005)<weight(.25)&&weight(.25)<weight(.3495));
  assert(weight(.3495)<1);
  for(const v of [.35,.3505,1])assert.equal(weight(v),1);
  assert.throws(()=>weight(-1));
  assert.throws(()=>gradual([move(100,0)]));
  assert.equal(gradual([move(100,.0005)]).smooth,100);
});
test('a top move cannot reweight the prefix, the hard rule can',()=>{
  const tail=move(100,0);
  const a=[...Array(11).fill(move(80,.6,.5)),move(0,.5,0),tail,tail,tail],b=[...a,tail];
  assert(measures(a).ending>measures(b).ending);
  assert.deepEqual(gradual(a),gradual(b));
  assert.equal(gradual(a).total,12);
  assert(gradual([...b,move(100,.25)]).smooth>gradual(b).smooth);
  assert(gradual([...b,move(10,.25,0)]).smooth<gradual([...b,move(90,.25,.24)]).smooth);
});
test('guard blocks a further fall but can switch off at the account boundary',()=>{
  assert.equal(displays(1500,1450,1100).guard.shown,1450);
  assert.equal(displays(1500,1450,1100).reduced.shown,1200);
  assert.equal(displays(1500,1500,1100).guard.shown,1200);
});
test('cut overlap separates turnover from totals and requires a prior deficit',()=>{
  const row=(old,hard,smooth)=>{
    const value=raw=>({raw,shown:raw});
    return {account:1500,rating:1500,q:{},shipped:value(old),wdl:value(old),accuracy:value(old),
      ending:value(hard),refit:value(old),...displays(1500,old,smooth)};
  };
  const x=diagnostics([row(1450,1300,1450),row(1450,1450,1300),row(1500,1200,1200)]);
  assert.deepEqual([x.smooth.cuts,x.smooth.kept,x.smooth.newCuts,x.smooth.resolved,x.smooth.aboveToBelow],[1,0,1,1,1]);
});
test('direction and boundaries for paired loss counts',()=>{
  const o={};
  cross(o,{loss:.25,top:false},{loss:.05,top:false},{adverse:true,missedMate:true},true);
  assert.equal(o.capture.only18,1);
  assert.equal(o.missedMate.matrix.large_moderate,1);
  assert.equal(o.all.sameBest,1);
});
