// Development-only synthetic oracle comparisons. No dataset or model reads.
import test from 'node:test';
import assert from 'node:assert/strict';
import {contextPeers,contextualRating} from '../../../lib/public-scoring.js';
import {calibratedReview} from '../../../lib/calibrated-review.js';
import {qualities,score} from '../E330-peer-quality/quality.mjs';
import {soften} from '../E313-narrow-peers/model.mjs';
import {pool,rows,review} from './synthetic.mjs';
import {COUNT,BYTES,encodeReference,sha256,readReference} from './reference.mjs';
import {createPeerLab,rmsQuality,prepareReview} from './runtime.mjs';

const both=['w','b'];
const standard=rows(), five=pool();
const bytes=encodeReference(standard,five);
const hash=await sha256(bytes);

async function compare(fixture,reference=standard,prior=five) {
  const {state,calibration,oracle}=fixture;
  const source=reference===standard && prior===five ? bytes : encodeReference(reference,prior);
  const digest=source===bytes ? hash : await sha256(source);
  const lab=createPeerLab({load:()=>new Response(source),sha256:digest});
  const saved=structuredClone(state);
  lab.view(state,calibration);
  await lab.settled();
  const actual=lab.view(state,calibration);
  const june={bandwidth:200,peers:reference.map(p=>({rating:p.rating,quality:p.rms,weight:1}))};
  const result=[];
  for (const color of both) {
    // The oracle reconstructs from the fabricated compact search rows, never
    // from runtime quality, the review's displayed accuracy or account estimate.
    const moves=oracle(color), rating=Number(state.players[color].rating);
    const expected=score(moves,rating,{five:prior},calibration,reference,true);
    const observed=actual[color]??null;
    assert.equal(rmsQuality(moves),qualities(moves)?.rms??null);
    if (!expected) {
      assert.equal(observed,null,color+' must abstain');
      result.push(null);
      continue;
    }
    const quality=qualities(moves).rms;
    const raw=contextualRating(rating,quality,moves.length,june);
    assert.deepEqual(observed,{rating,quality,raw:raw.rating,percentile:raw.percentile,
      effectiveSides:raw.effectiveSides,softened:soften(rating,raw.rating),estimate:expected.rms});
    assert.ok(Object.isFrozen(observed));
    result.push(observed.estimate);
  }
  assert.equal(actual.status,result.some(n=>n!==null)?'ready':'unavailable');
  assert.deepEqual(state,saved);
  return result;
}

test('the 30k codec preserves source order, duplicate rows and all earlier support bits',async()=>{
  assert.equal(standard.length,COUNT);
  assert.equal(BYTES,300649);
  const prior=pool();
  prior.peers.forEach((p,i)=>{p.rating=i===0?300:2350+(i%5);p.weight=1+i%3;});
  const payload=encodeReference(standard,prior);
  const model=await readReference(new Response(payload),await sha256(payload));
  assert.equal(model.prior(300),false);
  assert.equal(model.prior(2350),true);
  for(let rating=1;rating<=5000;rating++) {
    assert.equal(model.prior(rating),contextPeers(rating,prior).supported);
  }
  const normalized={bandwidth:200,peers:standard.map(({rating,rms})=>({rating,quality:rms,weight:1}))};
  for (const rating of [2350,1777,2400,5000,2350]) for (const quality of [0,20.25,71,100]) {
    const expected=contextualRating(rating,quality,10,normalized), actual=model.rank(rating,quality);
    assert.equal(actual.raw,expected.rating);
    assert.equal(actual.percentile,expected.percentile);
    assert.equal(actual.effectiveSides,expected.effectiveSides);
  }
});

test('weight is applied exactly once and zero opportunity cannot change RMS',()=>{
  const move=(quality,bestExpected)=>({eligible:true,quality,bestExpected});
  const partial=[move(90,1),move(70,.025),move(60,.05),move(0,0)];
  assert.equal(rmsQuality(partial),100-Math.sqrt((100+450+1600)/2.5));
  assert.equal(rmsQuality(partial.slice(0,3)),rmsQuality(partial));
  assert.equal(rmsQuality([move(100,0)]),null);
  assert.equal(rmsQuality([]),null);
  for (const bad of [move(101,1),move(-1,1),move(90,NaN),move(99,-.1),move(99,1.1),{...move(50,.5),eligible:false}])
    assert.throws(()=>rmsQuality([bad]));
});

test('exact E330 parity on completed SF19 reviews regardless of selected public method',async()=>{
  const fixture=review();
  assert.equal(fixture.state.calibrated.w.decisions,14);
  assert.equal(fixture.state.calibrated.b.decisions,13);
  assert.equal(fixture.state.calibrated.b.ratingMoves[1].eligible,false);
  const mixed=await compare(fixture);
  assert.ok(mixed.every(Number.isFinite));
  assert.deepEqual(await compare(review({mode:'moves'})),mixed);
  for(const style of ['perfect','miss','tail']) {
    assert.ok((await compare(review({style}))).every(Number.isFinite));
  }
  const one=await compare(review({plies:20}));
  assert.ok(Number.isFinite(one[0]));
  assert.equal(one[1],null);
  const missing=await compare(review({white:'?',black:'1750'}));
  assert.deepEqual(missing,[null,mixed[1]]);
  assert.deepEqual(await compare(review({style:'zero'})),[null,null]);
  assert.deepEqual(await compare(review({plies:18})),[null,null]);
  assert.deepEqual(await compare(review({white:0,black:5001})),[null,null]);
});

test('ties differing by one Float64 step, grid boundary and upper/lower clips',async()=>{
  const fixture=review({white:1225,black:1224});
  const tie=qualities(fixture.oracle('w')).rms;
  const bits=new DataView(new ArrayBuffer(8));
  bits.setFloat64(0,tie);
  const key=bits.getBigUint64(0);
  const values=[-1n,0n,1n].map(n=>{bits.setBigUint64(0,key+n);return bits.getFloat64(0);});
  assert.ok(values[0]<tie && tie<values[2]);
  assert.equal(new Set(values.map(Math.fround)).size,1);
  const adjacent=rows(i=>({rating:1200,rms:values[i%8===0?0:i%8<4?1:2]}));
  assert.ok((await compare(fixture,adjacent)).every(Number.isFinite));
  const high=rows(()=>({rating:1200,rms:100})), low=rows(()=>({rating:1200,rms:0}));
  await compare(review({style:'perfect',white:1225,black:1226}),high);
  assert.deepEqual(await compare(review({style:'perfect',white:5000,black:4999}),low),[5000,5000]);
  assert.deepEqual(await compare(review({style:'miss',white:1,black:2}),high),[0,0]);
});

test('a change in quality can move RMS Peers even when WDL inputs and current Peers stay equal',async()=>{
  const source=review(), changed=review(), {state,calibration}=changed;
  calibration.quality.choice.temperature*=.5;
  state.calibrated=calibratedReview(state.positions,state.bests,calibration,state.players,'context');
  for (const color of both) {
    assert.deepEqual(state.calibrated[color].ratingMoves,source.state.calibrated[color].ratingMoves);
    assert.equal(state.calibrated[color].rating,source.state.calibrated[color].rating);
  }
  assert.notDeepEqual(await compare(source),await compare(changed));
});

test('all three independent support gates abstain exactly when E330 does',async()=>{
  assert.deepEqual(await compare(review({shipped:pool(19)})),[null,null]);
  assert.deepEqual(await compare(review(),standard,pool(19)),[null,null]);
  const sparse=rows(i=>({rating:i===0?1:5000,rms:50}));
  const query={white:1,black:5000};
  const prior=pool();
  prior.peers.forEach((p,i)=>{p.rating=i===0?1:5000;});
  for(const result of [
    await compare(review(query),sparse),
    await compare(review(query),standard,prior),
    await compare(review({...query,shipped:prior})),
  ]) {
    assert.equal(result[0],null);
    assert.ok(Number.isFinite(result[1]));
  }
});

test('fractional and non-decimal header strings are explicitly unsupported',()=>{
  for (const white of ['1e3','1.2','1200.5',1224.999,'0x400',true,'?','']) {
    const {state,calibration}=review({white});
    assert.equal(prepareReview(state,calibration).w,null);
  }
});
