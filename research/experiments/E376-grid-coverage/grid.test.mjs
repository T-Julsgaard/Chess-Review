import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../E357-strength-ranges/ranges.mjs';
import {score} from '../E357-strength-ranges/audit.mjs';
import {learn,menu,predict,oracle,objective} from './grid.mjs';
import {capacity,asGrid} from './outcome.mjs';

const labels=[675,900,1200,1550,1850,2100];
const fixture=()=>Array.from({length:600},(_,i)=>{
  const y=labels[i%6],B=1001+i*2;
  return {B,H:B+(i%5)*7,y,sample:'general'};
});

test('exhaustive offsets contain both neighbors of B, with a fixed maximum width',()=>{
  assert.equal(menu.length,136);
  assert.equal(new Set(menu.map(v=>JSON.stringify(v))).size,136);
  for(const B of [799,800,819.5,949.99999,1100,1649.99,3000]){
    for(const action of menu){
      const r=predict({B,H:1300},{locations:[],displacements:[[]],actions:[action]});
      assert(r.shown&&r.upper-r.lower<=800&&r.lower<=B&&r.upper>=B);
      assert(r.lower===r.lo&&r.upper===r.hi);
    }
  }
});

test('hindsight has no 800-point rounding loophole and allows boundary equality',()=>{
  assert(oracle(1400,600).possible);
  assert(!oracle(1400.001,600).possible);
  assert(!oracle(1399.5,2199).possible);
  assert.equal(oracle(1550,1550).width,0);
  for(const B of [900,1077.5,1120])for(let y=500;y<2450;y+=50){
    let feasible=false;
    for(let i=0;i<=3000;i+=50){
      if(i<=Math.min(B,y)&&i+800>=Math.max(B,y))feasible=true;
    }
    assert.equal(oracle(B,y).possible,feasible);
  }
  const limits=capacity(fixture());
  assert.equal(limits.below.n,100);
  assert.equal(limits.below.above,0);
  assert.equal(capacity(fixture().slice(6)).below.selectiveCeiling,null);
});

test('shortfall cost acts on band rates, only over the miss allowance',()=>{
  const counts=Array(6).fill(100);
  assert.equal(objective({cost:1000,misses:[10,0,10,9,10,8]},20,counts),50);
  assert(Math.abs(objective({cost:1000,misses:[20,20,10,9,10,8]},20,counts)-250)<1e-8);
});

test('training and prediction have separate boundaries, grid penalty descends',()=>{
  const f=fixture(),{model,training}=learn(f);
  assert.equal(training.trace.at(-1).changes,0);
  assert(training.trace.length>=2);
  assert(training.trace.every((r,i,t)=>!i||r.objective<=t[i-1].objective));
  const clone=JSON.parse(JSON.stringify(model));
  for(const arm of ['candidate','control']){
    let cost=0;
    for(const r of f){
      const a=predict(r,model[arm]);
      assert.deepEqual(predict({B:r.B,H:r.H},clone[arm]),a);
      assert.deepEqual(predict({...r,y:NaN,sample:null,weight:NaN},model[arm]),a);
      cost+=score(r.y,a.lo,a.hi);
    }
    const summary=arm==='control'?training.trace[0]:training.trace.at(-1);
    assert.equal(cost/f.length,summary.meanScore);
  }
});

test('supplements can affect coverage but never ordinary fit or routing',()=>{
  const f=fixture(),extras=Array.from({length:20},()=>({...f[0],y:650,sample:'below'}));
  const a=learn(f),b=learn(f.concat(extras));
  assert.deepEqual(a.model.control,b.model.control);
  assert.equal(a.training.trace[0].meanScore,b.training.trace[0].meanScore);
  assert.equal(b.training.counts[0],120);
  assert.throws(()=>learn(f.concat({...extras[0],sample:'lower'})));
  assert.throws(()=>learn(f.map(r=>({...r,H:r.B}))));
});

test('legacy ranges compare at outward displayed endpoints, including withheld attempts',()=>{
  const r=asGrid(project(1275,878,1668));
  assert.deepEqual(r,{B:1275,lo:850,hi:1700,lower:850,upper:1700,shown:false});
  assert.throws(()=>asGrid({...r,shown:true}));
});
