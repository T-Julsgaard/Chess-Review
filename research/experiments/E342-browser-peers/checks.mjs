import assert from 'node:assert/strict';
import {summarize} from '../E339-peer-parity/cost.mjs';

export const ranges={quality:1e-10,effectiveSides:1e-8,percentile:1e-12,raw:1e-8,softened:1e-8};
export function ordinaryCheck(row,browser) {
  const {identity}=row;
  const chrome=browser==='chrome';
  assert.ok(chrome || browser==='firefox');
  assert.equal(row.page,'ordinary');
  assert.equal(identity.protocol,chrome?'chrome-extension:':'moz-extension:');
  assert.match(identity.agent,chrome?/Chrome\/\d+/:/Firefox\/\d+/);
  assert.equal(row.unwanted,0);
  assert.ok(Number.isInteger(row.exposed) && row.exposed>=0);
  assert.deepEqual(row.result,{inactive:8,modules:0,files:0});
}

export function inspect([off,on],browser,expected) {
  ordinaryCheck(off,browser);
  assert.equal(on.page,'developer');
  assert.equal(on.identity.agent,off.identity.agent);
  assert.equal(on.identity.protocol,off.identity.protocol);
  const {result}=on;
  assert.equal(result.modules,1);
  assert.equal(result.files,35);
  assert.deepEqual(result.safety,{ineligible:4,requests:2,refreshes:2,aborted:true,corruptLoads:2});
  const visible=[],delta=Object.fromEntries(Object.keys(ranges).map(k=>[k,0]));
  assert.equal(expected.length,4);
  assert.equal(result.expected.length,2);
  for(const view of result.expected) {
    assert.equal(view.status,'ready');
    for(const side of [view.w,view.b]) {
      const match=expected[visible.length];
      assert.equal(side.rating,match.rating);
      assert.equal(side.estimate,match.estimate);
      for(const [key,limit] of Object.entries(ranges)) {
        const d=Math.abs(side[key]-match[key]);
        assert.ok(Number.isFinite(side[key]) && d<=limit,key+' changed by '+d);
        delta[key]=Math.max(delta[key],d);
      }
      visible.push([side.rating,side.estimate]);
    }
  }
  const warm={};
  for(const [name,target] of Object.entries({initial:100,alternating:16,repeat:8})) {
    const samples=result.samples[name];
    warm[name]={...summarize(samples,target),zero:samples.filter(x=>x===0).length};
  }
  const {first,toHeaders,import:moduleMs}=result.timing;
  assert.ok([moduleMs,toHeaders,first].every(Number.isFinite));
  assert.ok(moduleMs>=0 && toHeaders>=moduleMs && first>=toHeaders);
  const stable={ordinary:off.result,safety:result.safety,modules:result.modules,files:result.files,visible};
  return {stable,delta,cold:{...result.timing,over100:first>100},warm,
    targets:Object.values(warm).every(t=>t.passes)};
}
