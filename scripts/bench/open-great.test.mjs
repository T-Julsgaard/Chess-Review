import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {route,policies,cost,qualifies} from './open-great-metrics.mjs';

const miss = {match:false,gap:12,nodes:8,valid:true};
const close = {match:true,gap:1,nodes:10,valid:true};
const good = {match:true,gap:5,nodes:8,valid:true};
const row = {nodes:100,wide:true,gap:15,save:true,samples:{8:miss,10:close}};
const screen = policies.either10;

test('one positive iteration or missing evidence keeps the candidate',()=>{
  assert.deepEqual(route(row,screen),{check:false,probe:10});
  for(const sample of [good,undefined,{...miss,valid:false}]) {
    assert.equal(route({...row,samples:{8:sample,10:close}},screen).check,true);
    assert.equal(route({...row,samples:{8:miss,10:sample}},screen).check,true);
  }
  assert.deepEqual(route({...row,protected:true},screen),{check:true,probe:0});
});

test('a screen only controls scheduling and cannot itself award a label',()=>{
  assert.equal(qualifies({...row,wide:false},15),false);
  assert.equal(qualifies({...row,gap:14.999},15),false);
  assert.equal(qualifies(row,15),true);
  assert.equal(qualifies({...row,old:true,gap:5},15),true);
});

test('charge a restart for positives and the cheap probe for every new candidate',()=>{
  const counts=cost([row,{...row,protected:true},{...row,samples:{8:good,10:close}}],screen,15);
  assert.equal(counts.candidates,2);
  assert.equal(counts.additional,2);
  assert.equal(counts.miss,1);
  assert.equal(counts.missedSaves,1);
  assert.equal(counts.restartShare,.6);
  assert.equal(counts.earlyStopShare,.55);
});

test('published totals, held-out slice and cold controls reconcile',()=>{
  const path = new URL('../../docs/benchmarks/2027-01-02-open-great/results.json',import.meta.url);
  const {all,development,replication,controls} = JSON.parse(readFileSync(path,'utf8'));
  assert.equal(all.games,100);
  assert.equal(all.plies,7091);
  assert.equal(development.games,50);
  assert.equal(replication.games,50);
  for (const slice of [all,development,replication]) {
    assert.equal(slice.roots,slice.protected+slice.coldProbes);
    assert(slice.scheduledNodes<slice.expandedNodes);
    for(const entry of Object.values(slice.thresholds)) {
      assert.equal(entry.hybrid,slice.old.count+entry.extra.count);
      assert.equal(entry.uniform,entry.hybrid-entry.uniformLost);
      assert.equal(entry.screen.miss,entry.extra.screenedOut);
    }
  }
  for(const key of ['plies','oldCandidates','wideCandidates','offers','brilliant','coldProbes','additionalChecks']) {
    assert.equal(all[key],development[key]+replication[key]);
  }
  assert.equal(controls.cold10.n,controls.cold10.sameFacts);
  assert.equal(controls.cold10.n,controls.roots.probes);
  assert.equal(controls.roots.roots,948);
});
