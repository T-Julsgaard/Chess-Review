import assert from 'node:assert/strict';
import test from 'node:test';
import {report,work,transitions} from './metrics.mjs';

const sample=[
  ['ordinary','near','near'],
  ['near','ordinary','near'],
  ['ordinary','decisive','ordinary'],
  ['decisive','otherWin','otherWin'],
  ['near','ordinary','decisive']
].map(([from,middle,final],index)=>({from,middle,final,index,under:true,general:true,
  voluntary:index!==0,top:true,proof:[{key:'root'+index,recovered:index===2}]}));
test('both directions, within-player disagreement and verification rerouting stay distinct',()=>{
  const a=transitions(sample,'wide');
  assert.equal(a.fixed,3);assert.equal(a.broke,1);assert.equal(a.mixed,1);
  assert.equal(a.fixedEntry,1);assert.equal(a.wrongEntry,1);assert.equal(a.fixedExit,2);
  assert.equal(a.falsePositive,1);assert.equal(a.falseNegative,0);
  assert.equal(a.rerouted,2);
  const b=report(sample,1000,3000);
  assert.equal(b.all.current.net,2);assert.equal(b.candidate.current.net,1);
  assert.equal(b.checks.ordinary.pass,false);
  assert.equal(b.checks.current.pass,true);assert.equal(b.checks.wide.pass,true);
});
test('recovery requests count, unselected games stay in the distribution and duplicates fail',()=>{
  const a=work(sample,'wide',100,1000);
  assert.equal(a.queries,5);assert.equal(a.recoveries,1);assert.equal(a.share,.06);
  assert.equal(a.targets.median,0);assert.equal(a.targets.p95,0);assert.equal(a.targets.p99,1);
  assert.equal(a.perGame.max,400000);
  assert.equal(work(sample,'original',100,1000).share,0);
  assert.throws(()=>work([...sample,sample[0]],'wide',100,1000));
  assert.equal(report(sample,100,1000).checks.wide.pass,false);
});
