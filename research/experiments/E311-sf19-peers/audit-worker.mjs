// Private worker for already admitted rows. Avoid loading panel modules that
// also register unrelated long-lived message listeners in a worker thread.
import {parentPort,workerData} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
const {Chess}=await import(workerData.chess);
const rates=workerData.jobs.map(({moves,color,n})=>{
  const a=audit(Chess,moves,color);
  assert.equal(a.n,n);
  return a.rate;
});
parentPort.postMessage(rates);
parentPort.close();
