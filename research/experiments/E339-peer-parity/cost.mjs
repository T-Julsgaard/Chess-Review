// Cost code is invoked only by the guarded study, except for unit tests
// injecting a synthetic clock. Measurements never include the parity oracle.
import assert from 'node:assert/strict';
import {deflateRawSync,gzipSync} from 'node:zlib';
import {createPeerLab} from '../E337-peer-runtime/runtime.mjs';

export function sizeReport(payload,reference) {
  const size=bytes=>({raw:bytes.length,deflate:deflateRawSync(bytes,{level:9}).length,
    gzip:gzipSync(bytes,{level:9}).length});
  return {binary:size(payload),pairs:size(Buffer.from(JSON.stringify(reference.map(r=>[r.rating,r.rms]))))};
}

export function budget(start,now,completed=0) {
  assert.ok(now>=start && now-start<20*60_000,'Calculation budget exhausted');
  if (completed===40) assert.ok((now-start)*5000/completed<15*60_000,'Projected sweep exceeds 15 minutes');
}
const round=n=>Math.round(n*1e6)/1e6;
export function summarize(samples,threshold) {
  assert.equal(samples.length,25);
  assert.ok(samples.every(x=>Number.isFinite(x) && x>=0));
  const sorted=[...samples].sort((a,b)=>a-b);
  const p95=sorted[Math.ceil(.95*sorted.length)-1];
  return {samples:samples.map(round),median:round(sorted[12]),p95:round(p95),
    max:round(sorted.at(-1)),threshold,passes:p95<threshold};
}

export async function cost({fixtures,calibration,payload,sha256,clock,check}) {
  const make=()=>createPeerLab({load:()=>new Response(payload),sha256});
  const read=(lab,i)=>lab.view(fixtures[i].state,calibration);
  const valid=projection=>assert.ok(projection.status==='ready' && projection.w && projection.b);
  async function first(lab,i) {
    assert.equal(read(lab,i).status,'loading');
    await lab.settled();
    return read(lab,i);
  }
  const alternating=make(), repeat=make();
  valid(await first(alternating,1));
  valid(await first(repeat,0));
  const samples={initial:[],alternating:[],repeat:[]};
  const keys=Object.keys(samples);
  for (let iteration=0;iteration<28;iteration++) {
    for(let offset=0;offset<keys.length;offset++) {
      const key=keys[(iteration+offset)%keys.length];
      const start=clock();
      const result=key==='initial' ? await first(make(),iteration%2) :
        key==='alternating' ? read(alternating,iteration%2) : read(repeat,0);
      const ms=clock()-start;
      valid(result);
      if (iteration>=3) samples[key].push(ms);
    }
    check();
  }
  return {initial:summarize(samples.initial,100),alternating:summarize(samples.alternating,16),
    repeat:summarize(samples.repeat,8)};
}
