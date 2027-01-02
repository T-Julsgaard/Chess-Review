import test from 'node:test';
import assert from 'node:assert/strict';
import {headers} from '../E340-peer-perfect/metrics.mjs';
import {stats,contrast,changes,midrank,oneMove,checks} from './response.mjs';

const score=(raw,shown=raw)=>({raw,shown});
test('ties from rounding remain distinct from true numerical ties',()=>{
  const x=contrast([[score(100),score(99.9,100)],[score(100),score(100)],[null,score(99)]]);
  assert.equal(x.raw.same,1);assert.equal(x.raw.drop,1);
  assert.equal(x.shown.same,2);assert.equal(x.missing,1);
});
test('missing support is not a recorded rating',()=>{
  assert.deepEqual(stats([null,undefined]),{n:0,missing:2,min:null,max:null,median:null});
  const x=contrast([[null,null],[score(500),score(800)]]);
  assert.equal(x.missing,1);assert.equal(x.shown.rise,1);assert.equal(x.shown.median,-300);
});
test('displayed 100 can have quality below the reference maximum',()=>{
  const v=Array.from({length:400},(_,i)=>i/4);
  assert.equal(midrank(v,99.5).shown,100);
  assert(midrank(v,99.5).raw<100);assert.equal(midrank(v,100).raw,100);
  assert.equal(midrank([10,10,90,90],90).raw,75);
});
test('locate observed transitions to the exact integer',()=>{
  const r=changes(x=>x>=127&&x<197,100,200,25);
  assert.deepEqual(r.edges.map(e=>[e.from,e.to,e.after]),[[126,127,true],[196,197,false]]);
  assert.equal(changes(()=>true).edges.length,0);
});
test('single-deficit identity respects opportunity weights',()=>{
  const b=[.01,.03,.12,.2,.28,.36];
  const move=(quality,bestExpected=.5)=>({quality,bestExpected,eligible:true,top:quality===100});
  const x=oneMove([move(100),move(60)],b);
  assert(Math.abs(x.rms-(100-40/Math.sqrt(2)))<1e-8);
  assert(Math.abs(x.learned-x.rms)<1e-8);
  assert.equal(oneMove([move(100),move(5,0)],b).learned,100);
  assert.throws(()=>oneMove([move(50),move(50)],b));
});
test('severe evidence does not substitute for close controls',()=>{
  const arm=n=>{
    const v=contrast(Array.from({length:n},()=>[score(100),score(90)]));
    return {n,accountFree:{learnedRank:v,rmsRank:v},
      peer:Object.fromEntries(headers.map(h=>[h,{learned:v,rms:v}]))};
  };
  const x={miss:arm(19),separation:arm(3)},r=checks(x,x);
  assert(r.learned.percentile.visible&&r.rms.peers[600].confirmed);
  assert.equal(r.learned.percentile.separation,null);
});
