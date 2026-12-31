import test from 'node:test';
import assert from 'node:assert/strict';
import {median,lossWeights,project,crossfit,calibrate,fold,primary} from './cells.mjs';
import {severity} from './model.mjs';

const rows=()=>Array.from({length:300},(_,i)=>({role:'cal',
  B:1200,H:850,T:800,P:800,R:800,shipped:1300,weight:1,y:[700,900,1200,1550,1800,2100][i%6]}));

test('weighted absolute minimum includes clipping, exact ties and the prior',()=>{
  const points=[{t:-1,m:1},{t:.3,m:2},{t:2,m:3}];
  assert.equal(median(points),.3);
  assert.equal(median(points.slice().reverse()),.3);
  assert.equal(median([{t:1.5,m:1}]),1);
  assert.equal(median([{t:-.5,m:1}]),0);
  assert.equal(median([...points,{t:0,m:3}]),.3);
  assert.equal(median([...points,{t:0,m:4}]),0);
  const score=a=>points.reduce((s,p)=>s+p.m*Math.abs(a-p.t),0);
  for(let i=0;i<=100;i++)assert(score(median(points))<=score(i/100)+1e-10);
  assert.throws(()=>median([{t:0,m:0}]));
});
test('mixed weights normalize sampling mass and never use test labels',()=>{
  const a=rows();
  a.forEach(r=>{if(r.y===1550)r.weight=10;});
  const m=lossWeights(a,true),n=lossWeights(a,false);
  assert(Math.abs(m.w[0]-(.5/750+.1/50))<1e-12);
  assert(Math.abs(m.w[5]-.5/750)<1e-12);
  assert(Math.abs(n.w[3]-10/750)<1e-12);
  a[1].role='test';assert.throws(()=>calibrate(a));
});
test('direction separated, no extrapolation, no unobserved cell interpolation',()=>{
  const a=rows();
  for(const r of a){r.B=r.y<1000?1200:1300;r.R=r.P=r.y<1000?800:1700;}
  const rules=calibrate(a);
  assert(rules[primary].alpha[4]>0&&rules[primary].alpha[3]>0);
  assert.equal(project({...a[0],P:1150},rules)[primary],1200);
  assert.equal(project({...a[0],P:1200},rules)[primary],1200);
  for(const r of a){
    const value=project(r,rules)[primary];
    assert(value>=Math.min(r.B,r.P)&&value<=Math.max(r.B,r.P));
    assert.equal(project({...r,y:2200,weight:0},rules)[primary],value);
  }
  assert.throws(()=>project(a[0],{}));
});
test('a rounded tie vetoes a downward cell but never an upward one',()=>{
  const a=rows();
  for(const r of a)if(r.y>=1000){r.B=1250;r.R=r.P=2000;}
  const tie={...a[0],y:1190};
  const v=project(tie,calibrate([...a,tie]));
  assert(v[primary]<1200);
  assert.equal(v.P_veto,1200);
  assert.equal(v.R_veto,1200);
});
test('each calibration action excludes its own label and every member of its fold',()=>{
  const a=rows(),b=crossfit(a);
  assert.equal(b.parts.reduce((s,p)=>s+p.n,0),a.length);
  const changed=a.map((r,i)=>fold(i)===0?{...r,y:600}:r);
  const next=crossfit(changed);
  assert.deepEqual(next.parts[0],b.parts[0]);
  for(let i=0;i<a.length;i++)if(fold(i)===0)assert.deepEqual(next.values[i],b.values[i]);
});
test('severity counts raw ties and display harm independently and excludes supplements',()=>{
  const d=severity([{base:1200,next:1180,y:1200,weight:1},{base:1200,next:1040,y:1190,weight:1},
    {base:600,next:500,y:650,weight:0}]);
  assert.equal(d.raw.total,20);
  assert.equal(d.shown.total,150);
  assert.equal(d.shown.perLow,.5);
});
