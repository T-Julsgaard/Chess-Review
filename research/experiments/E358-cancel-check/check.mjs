// Offline replay. Read only the aggregate record and synthetic harness
// events. Browser profiles and personal paths are not loaded.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest,revision} from '../../../scripts/bench/engine-offer-delay-plan.mjs';
import {probe,probeSha256,scheduleSha256,verifyEvents} from './protocol.mjs';
import {sources} from './source.mjs';

const roots=process.argv.slice(2).map(s=>s.replaceAll('\\','/'));
assert.equal(roots.length,2,'Provide two fresh run directories');
assert.notEqual(roots[0],roots[1]);
function replay(root) {
  assert.match(root,/^research\/runs\/E358\/run-[A-Za-z0-9_-]+$/);
  const bytes=name=>readFileSync(root+'/'+name);
  const plan=JSON.parse(bytes('plan.json')),result=JSON.parse(bytes('result.json'));
  for(const [k,v] of Object.entries(plan)) assert.deepEqual(result[k],v,k);
  assert.equal(result.revision,revision);
  assert.equal(result.probeSha256,probeSha256);
  assert.equal(result.scheduleSha256,scheduleSha256);
  assert.equal(result.logicalCPUs,1);
  assert.equal(result.browser,probe.browser);
  assert.deepEqual(result.hashes,sources(result.ref).hashes);
  const raw=bytes('events.ndjson'),lifecycle=bytes('lifecycle.json');
  assert.equal(digest(raw),result.rawSha256);
  assert.equal(digest(lifecycle),result.lifecycleSha256);
  const events=raw.toString('utf8').trimEnd().split('\n').map(l=>JSON.parse(l));
  const {rows,startup}=verifyEvents(events,JSON.parse(lifecycle));
  assert.deepEqual(rows,result.rows);
  assert.deepEqual(startup,result.startup);
  return result;
}
const [a,b]=roots.map(replay);
assert.equal(a.ref,b.ref);
assert.equal(a.node,b.node);
assert.equal(a.cpu,b.cpu);
assert.notEqual(a.started,b.started);
assert.notEqual(a.rawSha256,b.rawSha256);
assert(Date.parse(a.finished)<=Date.parse(b.started)||Date.parse(b.finished)<=Date.parse(a.started));
const rows=[...a.rows,...b.rows];
function stats(values) {
  assert(values.length&&values.every(x=>Number.isFinite(x)&&x>=0));
  const x=values.sort((a,b)=>a-b),n=x.length;
  const round=v=>Math.round(v*100)/100;
  return {n,median:round((x[Math.floor((n-1)/2)]+x[Math.floor(n/2)])/2),
    p95:round(x[Math.ceil(n*.95)-1]),max:round(x[n-1])};
}
function summarize(group) {
  const count=fn=>group.filter(fn).length;
  return {
    stop:count(x=>x.action==='stop'),early:count(x=>x.early),
    terminate:count(x=>x.action==='terminate'),overruns:count(x=>x.overrun),
    drainMs:stats(group.map(x=>x.drainMs)),replacementMs:stats(group.map(x=>x.publishMs))
  };
}
const controls=Object.fromEntries(['top','offer'].map(kind=>[kind,
  stats(rows.filter(r=>r.kind===kind).map(r=>r.followMs))]));
const cases={};
for(const kind of ['grace','drain','forced']) for(const leg of [0,1]) {
  const group=rows.filter(r=>r.kind===kind&&r.leg===leg);
  assert.equal(group.length,8);
  cases[kind+'_'+(leg?'played':'root')]=summarize(group);
}
const sessions=[a,b].map(({started,finished,rawSha256,lifecycleSha256,startup,rows})=>({
  started,finished,rawSha256,lifecycleSha256,workers:startup.length,
  trials:rows.length,overruns:rows.filter(r=>r.overrun).length
}));
console.log(JSON.stringify({ref:a.ref,browser:a.browser,cpu:a.cpu,probeSha256,scheduleSha256,sessions,
  startupMs:stats([...a.startup,...b.startup]),controls,cases,late:summarize(rows.filter(r=>r.kind==='late'))},null,2));
