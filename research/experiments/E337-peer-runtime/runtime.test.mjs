// Synthetic mechanics only. All references are local in-memory byte streams.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pool,rows,review} from './synthetic.mjs';
import {createPeerLab,VIEW,prepareReview} from './runtime.mjs';
import {encodeReference,sha256,readReference,BYTES} from './reference.mjs';

const reference=rows(), five=pool(), bytes=encodeReference(reference,five), hash=await sha256(bytes);
function freeze(object) {
  if (object && typeof object==='object' && !Object.isFrozen(object)) {
    Object.freeze(object);
    for(const entry of Object.values(object)) freeze(entry);
  }
  return object;
}
function stream() {
  return new Response(new ReadableStream({start(controller) {
    for(let i=0;i<BYTES;i+=7919) controller.enqueue(bytes.slice(i,i+7919));
    controller.close();
  }}));
}

test('disabled and incompatible views do not request the reference',()=>{
  let requests=0;
  const lab=createPeerLab({load:()=>{requests++;return stream();},sha256:hash});
  const fixture=review();
  for(const view of ['current','preview','model',undefined,'bad']) {
    const state=structuredClone(fixture.state);
    state.settings.devRatingView=view;
    assert.equal(lab.view(state,fixture.calibration).status,'inactive');
  }
  for(const change of [
    s=>s.blank=true, s=>s.analyzing=true, s=>s.analysisError='failed', s=>s.total++,
    s=>s.positions[0].fen=s.positions[1].fen, s=>s.headers.FEN=s.positions[0].fen,
    s=>s.headers.Variant='Chess960', s=>s.headers.Variant='Antichess',
    s=>s.headers.SetUp='1', s=>s.meta.rules='odds', s=>s.activeEngineBuild='nnue',
    s=>s.bests[6].calibration.build='nnue', s=>s.bests[7].calibration.nodes=200000,
    s=>s.bests[7].calibration.version='old', s=>s.bests[7].calibration.contextVersion=null,
    s=>s.bests[4].ratingEvidence.candidateVersion='old',
    s=>s.bests[4].ratingEvidence.bestmove='a1a1', s=>s.bests[4].ratingEvidence.best.cp++,
    s=>s.bests[5].ratingEvidence.played.wdl=[0,0,1000],
    s=>s.bests[5].ratingEvidence.played.wdl=[1,1,1],
    s=>delete s.bests[8].ratingEvidence, s=>s.bests.pop(), s=>s.positions[2].color='w',
    s=>s.calibrated.w.complete=false, s=>s.calibrated.w.moves[0].quality++,
    s=>s.calibrated.b.ratingMoves[1].eligible=true, s=>s.calibrated.w.ratingMoves[1].legalChoices=1,
    s=>s.calibrated.w.moves[0].ply=3, s=>s.calibrated.b.ratingMoves.reverse(),
    s=>s.calibrated.b.ratingMoves[0].bestExpected=.111, s=>s.calibrated.w.ratingMoves[0].loss=.778,
    s=>s.calibrated.b.moves.pop(), s=>s.calibrated.w.decisions--,
    s=>s.calibrated.w.ratingMoves[0].engine='sf18',s=>s.calibrated.w.moves[0].engine='nnue',
    s=>s.players={},s=>s.calibrated=null,
  ]) {
    const state=structuredClone(fixture.state);
    change(state);
    assert.deepEqual(lab.view(state,fixture.calibration),{status:'unavailable'},String(change));
  }
  for(const options of [{style:'zero'},{plies:18},{shipped:pool(19)}]) {
    const {state,calibration}=review(options);
    assert.equal(lab.view(state,calibration).status,'unavailable');
  }
  assert.equal(prepareReview(fixture.state,null),null);
  assert.equal(requests,0);
});

test('one lazy load, no mutation or engine calls, no stale result across navigation',async t=>{
  let requests=0, refreshes=0, workers=0;
  const before=Object.getOwnPropertyDescriptor(globalThis,'Worker');
  Object.defineProperty(globalThis,'Worker',{configurable:true,value:class {
    constructor() { workers++; throw Error('A peer projection may not start Stockfish'); }
  }});
  t.after(()=>{if(before) Object.defineProperty(globalThis,'Worker',before);else delete globalThis.Worker;});
  t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected request outside the injected loader');});
  const gate=Promise.withResolvers();
  const a=freeze(review()), b=freeze(review({white:900,black:1700,style:'miss'}));
  const snapshot=structuredClone([a.state,b.state]);
  const lab=createPeerLab({sha256:hash,load:()=>{requests++;return gate.promise;},refresh:(...args)=>{
    refreshes++;
    assert.equal(args.length,0);
  }});
  assert.equal(lab.view(a.state,a.calibration).status,'loading');
  assert.equal(lab.view(b.state,b.calibration).status,'loading');
  const inactive={...b.state,settings:{devRatingView:'current'}};
  assert.equal(lab.view(inactive,b.calibration).status,'inactive');
  gate.resolve(stream());
  await lab.settled();
  assert.equal(lab.view(inactive,b.calibration).status,'inactive');
  assert.equal(refreshes,1);
  const projected=lab.view(b.state,b.calibration);
  assert.equal(projected.status,'ready');
  assert.equal(projected.w.rating,900);
  assert.equal(projected.b.rating,1700);
  assert.equal(lab.view(b.state,b.calibration).w,projected.w);
  const earlier=lab.view(a.state,a.calibration);
  assert.equal(earlier.status,'ready');
  assert.equal(earlier.w.rating,1200);
  assert.notEqual(earlier.w.quality,projected.w.quality);
  const changed=structuredClone(a.state);
  changed.players.w.rating='905';
  assert.equal(lab.view(changed,a.calibration).w.rating,905);
  changed.bests[0].calibration.nodes=17;
  assert.equal(lab.view(changed,a.calibration).status,'unavailable');
  assert.equal(requests,1);
  assert.equal(workers,0);
  assert.deepEqual([a.state,b.state],snapshot);
});

test('load failures never poison another view and only explicit retry restarts work',async()=>{
  const {state,calibration}=review(), snapshot=structuredClone(state);
  const failures=[
    ()=>{throw Error('No bundled file');},
    ()=>new Response(null,{status:404}),
    ()=>new Response(null,{status:200}),
    ()=>new Response(bytes.slice(0,-1)),
    ()=>new Response(new Uint8Array(BYTES+1)),
    ()=>new Response(Uint8Array.of(31,139,8,0)),
    ()=>{const bad=bytes.slice();bad[bad.length-1]^=1;return new Response(bad);},
    ()=>new Response(new ReadableStream({start(c){c.error(Error('Interrupted stream'));}})),
  ];
  for (const fail of failures) {
    let calls=0;
    const lab=createPeerLab({sha256:hash,load:()=>++calls===1?fail():stream()});
    assert.equal(lab.view(state,calibration).status,'loading');
    await lab.settled();
    assert.deepEqual(lab.view(state,calibration),{status:'error',retry:true});
    const old={...state,settings:{devRatingView:'model'}};
    assert.equal(lab.view(old,calibration).status,'inactive');
    assert.equal(lab.view(state,calibration).status,'error');
    assert.equal(calls,1);
    assert.equal(lab.retry(state,calibration).status,'loading');
    assert.equal(lab.retry(state,calibration).status,'loading');
    await lab.settled();
    assert.equal(lab.view(state,calibration).status,'ready');
    assert.equal(calls,2);
    assert.deepEqual(state,snapshot);
  }
});

test('invalid structure fails even when the supplied digest matches',async()=>{
  for (const edit of [
    v=>v.setUint32(0,0), v=>v.setUint32(4,2,true), v=>v.setUint32(8,29999,true),
    v=>v.setUint32(12,400,true), v=>v.setUint32(16,19,true),v=>v.setUint32(20,5001,true),
    v=>v.setUint16(24,0,true),v=>v.setUint16(24,5001,true),
    v=>v.setFloat64(60024,NaN,true),v=>v.setFloat64(60024,101,true),
  ]) {
    const bad=bytes.slice();
    edit(new DataView(bad.buffer));
    await assert.rejects(readReference(new Response(bad),await sha256(bad)),/Invalid peer reference/);
  }
  for (const patch of [{rms:Infinity},{rms:-1},{rating:1.5},{rating:65537}])
    assert.throws(()=>encodeReference([{...reference[0],...patch},...reference.slice(1)],five));
  assert.throws(()=>encodeReference(reference.slice(1),five));
  assert.throws(()=>encodeReference(reference,null));
  assert.throws(()=>encodeReference(reference,pool(0)));
  await assert.rejects(readReference(new Response(bytes),'missing'));
});

test('a late response from a cancelled request cannot poison a successful retry',async()=>{
  const {state,calibration}=review();
  const first=Promise.withResolvers(), entered=Promise.withResolvers();
  let requests=0, notifications=0;
  const lab=createPeerLab({sha256:hash,load:({signal})=>{
    if (++requests>1) return stream();
    entered.resolve(signal);
    return first.promise;
  },refresh:()=>notifications++});
  lab.view(state,calibration);
  const old=lab.settled(), signal=await entered.promise;
  lab.cancel();
  assert.ok(signal.aborted);
  assert.equal(lab.view(state,calibration).retry,true);
  lab.retry(state,calibration);
  await lab.settled();
  assert.equal(lab.view(state,calibration).status,'ready');
  first.resolve(new Response(bytes.slice(0,20)));
  await old;
  assert.equal(lab.view(state,calibration).status,'ready');
  assert.equal(requests,2);
  assert.equal(notifications,2);
});

test('the loader can release a stalled byte stream',async()=>{
  const entered=Promise.withResolvers(), controller=new AbortController();
  let stopped=false;
  const inflight=readReference(new Response(new ReadableStream({
    pull() {entered.resolve();},
    cancel() {stopped=true;},
  })),hash,controller.signal);
  await entered.promise;
  controller.abort();
  await assert.rejects(inflight,/Invalid peer reference/);
  assert.equal(stopped,true);
});

test('oversized streams are cancelled and growing byte sources cannot alter a loaded reference',async()=>{
  let cancelled=false;
  await assert.rejects(readReference(new Response(new ReadableStream({
    start(c) {c.enqueue(new Uint8Array(BYTES+1));},
    cancel() {cancelled=true;},
  })),hash),/Invalid peer reference/);
  assert.equal(cancelled,true);
  const original=bytes.slice();
  const model=await readReference(new Response(original),hash);
  const old=model.rank(1500,70);
  original.fill(0);
  assert.deepEqual(model.rank(1500,70),old);
  assert.equal(model.rank(1.5,50),null);
  assert.equal(model.rank(1500,NaN),null);
  assert.equal(VIEW,'peer-rms');
});
