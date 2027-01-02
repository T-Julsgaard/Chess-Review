import test from 'node:test';
import assert from 'node:assert/strict';
import {policy, greatCounts, agreements, comparePanels, elapsed, median} from './two-line-metrics.mjs';

const ref = {bestmove:'a',lines:[{pv:'a x'},{pv:'b y'}]};
const other = {bestmove:'a',lines:[{pv:'a z'},{pv:'c y'}]};
const row = {results:{
  16:{result:ref,ms:100,valid:true},
  20000:{result:other,ms:10,valid:false},
  40000:{result:other,ms:20,valid:true},
  80000:{result:other,ms:40,valid:true},
}};

test('a search saved by the gate is never charged twice and a failed search always costs time', () => {
  assert.equal(policy(row,20000,true,true).ms,100);
  assert.equal(policy(row,40000,true,true).result,ref);
  assert.equal(policy(row,20000,true,false).ms,110);
  assert.equal(policy(row,20000,false,true).result,ref);
  assert.equal(policy(row,40000,false,true).ms,20);
  assert.equal(policy(row,40000,false,true).result,other);
  assert.equal(policy(row,'ladder',false,true).ms,30);
  const none = structuredClone(row);
  none.results[40000].valid = none.results[80000].valid = false;
  assert.equal(policy(none,'ladder',false,true).ms,170);
});

test('missing and additional Great labels have different denominators', () => {
  const change = greatCounts(['great','best','great','best'],['great','great','best','great']);
  assert.deepEqual(change,{kept:1,added:2,lost:1,changed:3});
  const metrics = agreements([change]);
  assert.equal(metrics.recall,1/2);
  assert.equal(metrics.precision,1/3);
  assert.equal(metrics.recall95,null);
  assert.equal(agreements([greatCounts(['best'],['best'])]).recall,null);
});

test('agreement considers the first move of each PV and excludes forced runner-ups', () => {
  const diff = comparePanels(ref,other,x=>x===ref);
  assert.deepEqual(diff,{first:true,second:false,pair:false,criticalLost:true,criticalAdded:false});
  const forced = {...ref,lines:ref.lines.slice(0,1)};
  assert.equal(comparePanels(forced,forced,()=>false).pair,null);
});

test('queue estimates include the last busy worker and medians weight games equally', () => {
  assert.equal(elapsed([8,1,1,1],2),8);
  assert.equal(elapsed([4,3,2,9],2),13);
  assert.equal(median([3,5,10,1]),4);
  assert.equal(median([10,1,5]),5);
});
