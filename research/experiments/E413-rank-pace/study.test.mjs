import test from 'node:test';
import assert from 'node:assert/strict';
import {ridge} from '../E404-pace-risk/risk.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {solve,predict} from './ridge.mjs';
import {ranks,fit,assess,bound} from './assessment.mjs';

test('midranks are symmetric and invariant to a monotone relabeling',()=>{
  const answers=[.875,.25,.625,.25];
  assert.deepEqual(ranks([4,1,2,1]),answers);
  assert.deepEqual(ranks([900,600,850,600]),answers);
  assert.deepEqual(ranks([100,100,100]),[.5,.5,.5]);
});

test('binary restriction reproduces E404 and continuous regression is not clipped',()=>{
  const train=Array.from({length:10},(_,i)=>({x:[i,i%3,1],target:Number(i>=5),delta:i-4}));
  const reference=ridge(train,3),m=solve(train,3);
  for(const a of train)assert.equal(Math.max(0,Math.min(1,predict(m,a.x))),reference.predict(a.x));
  assert(predict(m,[100,1,1])>1);
  const x=solve([{x:[-1],target:.25},{x:[1],target:.75}],1);
  assert(Math.abs(predict(x,[1])-(.5+.25/1.05))<1e-12);
});

test('training ranks exclude held labels, unsupported observations and whole cells',()=>{
  const rows=Array.from({length:80},(_,i)=>({i,fold:i%5,cell:i%5,x:[i%7,1],y:900+i,
    timing:i%13?Array(12).fill(i%9):null}));
  const ref=fit(rows,0,2);
  assert.deepEqual(fit(rows.map(r=>!r.fold||!r.timing?{...r,y:200}:r),0,2),ref);
  assert.equal(ref.predictions[0].pace,ref.predictions[0].plain);
  assert.throws(()=>fit(rows.map(r=>r.i===1?{...r,cell:0}:r),0,2));
});

test('safety bound keeps the original target when ranks change and pools ties',()=>{
  const rows=[{B:1000,H:700,y:700,pace:1},{B:1000,H:950,y:1200,pace:1}];
  for(const cap of [false,true]){
    const v=bound(rows,'pace',['below'],cap);
    assert.equal(v.required,150);
    assert.equal(v.levels,1);
    assert.equal(v.minimum,1);
    assert.equal(v.safe,0);
    const better=bound([{...rows[0],pace:0},rows[1]],'pace',['below'],cap);
    assert.equal(better.required,v.required);
    assert.equal(better.minimum,0);
  }
});

test('exact errors, low starting scores and rounded ties are counted independently',()=>{
  const rows=[600,640,810,860,1100,1110,1510,1520,1810,1850,2100,2300].map(y=>({y,B:y+2,H:y-50}));
  const a=rows.map(r=>r.B),b=rows.map(r=>r.B-50);
  const v=assess(rows,{plain:a,pace:b},true,40).groups.general;
  assert.equal(v.pace.cuts,rows.length);
  assert.equal(v.pace.tie,rows.length);
  assert.equal(v.pace.further,rows.filter(r=>display(r.B)<=r.y).length);
  assert.equal(v.added.mean,v.pace.gain.mean);
});
