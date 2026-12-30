import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {once} from 'node:events';
test('synthetic audit returns its result then exits without further messages',{timeout:10000},async t=>{
  const jobs=[{moves:['a2a3','h7h6'],color:'w',n:1}];
  const w=new Worker(new URL('./audit-worker.mjs',import.meta.url),
    {workerData:{jobs,chess:new URL('../../../lib/chess.js',import.meta.url).href}});
  t.after(()=>w.terminate());
  const exit=once(w,'exit');
  assert.deepEqual(await once(w,'message'),[[0]]);
  assert.deepEqual(await exit,[0]);
});
