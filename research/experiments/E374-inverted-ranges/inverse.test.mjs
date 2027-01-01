import test from 'node:test';
import assert from 'node:assert/strict';
import {fold} from '../E344-persistent-errors/cells.mjs';
import {invert,rotation,calibrate,compute} from './inverse.mjs';

const labels=[750,800,1000,1400,1800,2000];
const fixture=n=>Array.from({length:6*n},(_,i)=>{
  const y=labels[i%6],j=Math.floor(i/6);
  return {y,H:y+j,B:y+31,weight:1+i%6};
});

test('one radius reproduces the symmetric hull across thresholds',()=>{
  for(const H of [0,799.9,...labels,2799])for(const q of [0,20,333,4000]){
    const {interval,gap,extra}=invert({B:H+1,H},Array(6).fill(q));
    assert.equal(gap,0);
    assert.equal(interval.lo,H-q);
    assert.equal(interval.hi,Math.max(H+1,H+q));
    assert.equal(extra,q===0?1:0);
  }
});

test('a disconnected beginner interval is preserved, gaps and B extensions are visible',()=>{
  const {interval,gap,extra}=invert({H:1050,B:1475},[351,1,25,2,4,0]);
  assert.deepEqual(interval,{lo:699,hi:1475,B:1475,lower:650,upper:1500,shown:false});
  assert.equal(gap,225);
  assert.equal(extra,400);
  const x=invert({H:1100,B:1100},[300,1,40,300,0,0]);
  assert.equal(x.interval.lo,1060); // 800 is excluded from the lowest band
  assert.equal(x.interval.hi,1400); // 1400 is included in the fourth
});

test('every candidate passing its own band test is inside the hull',()=>{
  const q=[452,211,0,224,350,502];
  for(let H=300;H<2500;H+=53){
    const {interval}=invert({B:1100,H},q);
    for(let y=1;y<2500;y++){
      const index=[800,1000,1400,1800,2000].filter(t=>t<=y).length;
      if(Math.abs(y-H)<=q[index])assert(y>=interval.lo&&y<=interval.hi);
    }
  }
});

test('finite rank, constant weights within band, sparse bands fail closed',()=>{
  assert.deepEqual(calibrate(fixture(9)).radii,Array(6).fill(8));
  assert.deepEqual(calibrate(fixture(19)).radii,Array(6).fill(17));
  assert.throws(()=>calibrate(fixture(8)));
  const broken=fixture(19);
  broken[5].weight=1;
  assert.throws(()=>calibrate(broken));
  assert.throws(()=>invert({B:1000,H:NaN},[0,0,0,0,0,0]));
});

test('no evaluation targets or design weights in projection',()=>{
  const rows=fixture(50);
  for(let f=0;f<5;f++){
    const blind=rows.map(({B,H},i)=>fold(i)===f?{B,H}:rows[i]);
    assert.deepEqual(rotation(rows,f),rotation(blind,f));
  }
  const {parts,values}=compute(rows);
  assert.equal(parts.length,5);
  assert.equal(values.length,rows.length);
  for(const [i,{candidate,control}] of values.entries()){
    for(const v of [candidate,control]){
      assert(v.lo<=rows[i].B&&v.hi>=rows[i].B);
      assert(v.lower<=v.lo&&v.upper>=v.hi);
    }
  }
});
