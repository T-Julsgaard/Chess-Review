import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {timeline,simultaneous} from './grid.mjs';

const game=(a,b,w=50)=>{
  const score=raw=>({raw,shown:w===50?display(raw):Math.round(raw)});
  return {a:score(a),b:score(b)};
};
const check=(pairs,w=50)=>timeline(pairs,'a','b',w);
const close=(x,y)=>assert(Math.abs(x-y)<1e-10);
test('a win lost to rounding retains the raw order',()=>{
  const {summary:t}=check([[game(1100,1010),game(1000,1000)]]);
  assert.equal(t.hidden,1);assert.equal(t.reversal,0);
  assert.equal(t.actual,-.5);assert.equal(t.raw,0);
  close(t.negative,.8);close(t.mean,-.4);
});
test('ties and reversals are distinguished before rounding',()=>{
  const {summary:t}=check([[game(800,702),game(600,707)],[game(800,700),game(600,700)]]);
  assert.equal(t.rawTie,1);assert.equal(t.reversal,1);assert.equal(t.hidden,0);
});
test('the public Peers clamp is separated from rounding',()=>{
  const {summary:t}=check([[game(5000,5200),game(4900,5100)]]);
  assert.equal(t.raw,0);assert.equal(t.clipped,-.5);assert.equal(t.clamps,2);
});
test('non-overlapping wins never satisfy a joint improvement',()=>{
  const first=check([[game(10,10.5,1),game(10,10,1)]],1);
  const second=check([[game(10,11,1),game(10,10.5,1)]],1);
  assert.equal(first.summary.actual,.5);
  for(const series of [first,second])assert.equal(simultaneous([{series,strict:true}]).share,.5);
  const result=simultaneous([first,second].map(series=>({series,strict:true})));
  assert.equal(result.share,0);assert.equal(result.sufficient,false);
});
test('exact interval sweep matches every midpoint in an eighth-step grid',()=>{
  const pairs=Array.from({length:47},(_,j)=>[game(50+j%7/8,50+j%5/8,1),
    game(49+(j*3)%17/8,50+((j*5)%9)/8,1)]);
  const {summary:r}=check(pairs,1);
  const signs=Array.from({length:8},(_,j)=>{
    const dir=([a,b],k)=>Math.sign(Math.floor(a[k].raw+(j+.5)/8)-Math.floor(b[k].raw+(j+.5)/8));
    return pairs.reduce((s,p)=>s+dir(p,'b')-dir(p,'a'),0);
  });
  assert.equal(r.negative,signs.filter(x=>x<0).length/8);
  assert.equal(r.positive,signs.filter(x=>x>0).length/8);
  close(r.mean,signs.reduce((a,b)=>a+b,0)/(16*pairs.length));
});
