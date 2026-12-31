// Hand-authored numerical controls only, no game or fitted model artifacts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {contextualRating,ratingGameQuality} from '../../../lib/public-scoring.js';
import {display} from '../E285-engine-performance/performance.mjs';
import {series,soften} from '../E313-narrow-peers/model.mjs';
import {qualities,score} from './quality.mjs';

const fields=['fresh','rms','worst','blend'];
const move=(quality,bestExpected=.5,loss=0)=>({quality,bestExpected,played:bestExpected-loss,loss,eligible:true});
const repeat=(n,m)=>Array.from({length:n},()=>({...m}));
const uniform=repeat(10,move(75,.5,.25));
function flat(n=32,below=0,ties=n-below) {
  const qualities=Array.from({length:n},(_,i)=>i<below?50:i<below+ties?75:90);
  const model={bandwidth:200,peers:qualities.map(quality=>({rating:1200,quality,weight:1}))};
  const reference=qualities.map(q=>({rating:1200,fresh:q,rms:q,worst:q,blend:q}));
  return {models:{five:model},calibration:{context:{sf19:{model}}},reference};
}
function estimate(f,moves=uniform,rating=1200,parity=true) {
  return score(moves,rating,f.models,f.calibration,f.reference,parity);
}

test('fractional opportunity, independent RMS and largest three arithmetic',()=>{
  const moves=[move(90),move(70,.025),move(60,.05),move(0,0)];
  const fresh=100-65/2.5,worst=100-(40+15+10)/3;
  assert.deepEqual(qualities(moves),{fresh,rms:100-Math.sqrt((100+450+1600)/2.5),
    worst,blend:(fresh+worst)/2});
  assert.equal(qualities([move(40)]).worst,80);
  assert.equal(qualities([move(40),move(40)]).worst,60);
  assert.equal(qualities([...repeat(5,move(40)),move(0,.01)]).worst,40);
  assert.deepEqual(qualities(repeat(12,move(100))),{fresh:100,rms:100,worst:100,blend:100});
  assert.deepEqual(qualities(repeat(12,move(0))),{fresh:0,rms:0,worst:0,blend:0});
  assert.throws(()=>qualities([move(101)]));
  assert.throws(()=>qualities([move(60,-.1)]));
  assert.throws(()=>qualities([{...move(50),eligible:false}]));
});

test('one severe miss survives a long sequence of perfect and zero-opportunity moves',()=>{
  const a=[move(10),...repeat(9,move(100))],b=[...a,...repeat(190,move(100))];
  const before=qualities(a),after=qualities(b);
  assert.equal(before.worst,70);
  assert.equal(after.worst,before.worst);
  assert(after.fresh>before.fresh&&after.rms>before.rms&&after.blend>before.blend);
  assert.deepEqual(qualities([...a,...repeat(190,move(0,0))]),before);
  let prev=before;
  for(let i=11;i<=200;i++) {
    const next=qualities(b.slice(0,i));
    for(const k of fields) assert(next[k]>=prev[k]);
    prev=next;
  }
});

test('missing opportunity, short excerpts and low effective support never fall back',()=>{
  const f=flat();
  const unsupported=repeat(10,move(100,0));
  assert.equal(qualities([]),null);
  assert.equal(qualities(unsupported),null);
  assert.equal(estimate(f,unsupported),null);
  assert.equal(estimate(f,uniform.slice(1)),null);
  for(const rating of [0,5001,NaN]) assert.equal(estimate(f,uniform,rating),null);
  assert.equal(estimate({...f,reference:[]}),null);
  assert.equal(estimate({...f,models:flat(19).models}),null);
  assert.equal(estimate({...f,calibration:flat(19).calibration}),null);
  assert.equal(estimate({...f,reference:flat(19).reference}),null);
  const sparse=f.reference.map((peer,i)=>({...peer,rating:i===0?1200:4500}));
  assert.equal(estimate({...f,reference:sparse}),null);
  const zero=flat();
  for(const p of zero.models.five.peers) p.weight=0;
  assert.equal(estimate(zero),null);
});

test('exact ties, 50-point grid midpoint and display caps',()=>{
  const f=flat();
  for(const [rating,expected] of [[1224.999,1200],[1225,1250],[1225.001,1250]]) {
    const result=estimate(f,uniform,rating);
    assert.equal(result.minimum,32);
    for(const name of ['account','shipped','fiveSoft',...fields]) assert.equal(result[name],expected);
  }
  for(const [rating,below,expected] of [[1,0,0],[5000,32,5000]]) {
    const r=estimate(flat(32,below,0),uniform,rating);
    for(const name of ['shipped','fiveSoft',...fields]) assert.equal(r[name],expected);
  }
});

test('regularized percentiles on either side of soft display boundaries',()=>{
  for(const [below,raw,soft] of [[17,1200,1200],[18,1250,1250],[20,1300,1250],
    [21,1300,1300],[11,1100,1100],[12,1100,1150]]) {
    const result=estimate(flat(32,below,0));
    assert.equal(result.shipped,raw);
    for(const name of ['fiveSoft',...fields]) assert.equal(result[name],soft);
  }
});

test('public parity with distinct references, nonuniform weights, repeated ratings and scores',()=>{
  const {models,reference}=flat(96);
  const {calibration}=flat(64);
  for(const [i,p] of models.five.peers.entries()) {
    p.weight=1+i%3;
    p.rating=1200+10*(i%13);
    p.quality=60+i%41;
  }
  const peers=calibration.context.sf19.model;
  peers.bandwidth=400;
  for(const [i,p] of peers.peers.entries()) p.quality=75+i%25;
  const ref=reference.map((r,i)=>({...r,rating:1050+3*i,fresh:60+i%41,
    rms:58+i%35,worst:45+i%55,blend:65+i%32}));
  const moves=Array.from({length:34},(_,i)=>move(100-i%14*3,i%4===0?.025:.7,i%5===0?.02:.01));
  const q=qualities(moves);
  assert.equal(q.fresh,series(moves).at(-1).five);
  for(const rating of [1251,1488,1251,1375,1488]) {
    const a=score(moves,rating,models,calibration,ref,false);
    const checked=score(moves,rating,models,calibration,ref,true);
    assert.deepEqual(a,checked);
    const size=[];
    function check(model,value,name) {
      const expected=contextualRating(rating,value,moves.length,model);
      assert(expected.adjusted);
      size.push(expected.effectiveSides);
      assert.equal(a[name],display(name==='shipped'?expected.rating:soften(rating,expected.rating)));
    }
    check(peers,ratingGameQuality(moves),'shipped');
    check(models.five,q.fresh,'fiveSoft');
    for(const k of fields) check({bandwidth:200,peers:ref.map(p=>({rating:p.rating,quality:p[k],weight:1}))},q[k],k);
    assert.equal(a.minimum,Math.min(...size));
  }
});
