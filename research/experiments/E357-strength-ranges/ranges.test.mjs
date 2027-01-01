import assert from 'node:assert/strict';
import test from 'node:test';
import {fold} from '../E344-persistent-errors/cells.mjs';
import {signals,quantile,project,rotation,ranges} from './ranges.mjs';
import {score,evaluate,report} from './audit.mjs';

// Fabricated numbers only. Alternating signs encode deliberately obvious
// disagreement so failures can be diagnosed without any real records.
const fake=(n=500)=>Array.from({length:n},(_,i)=>{
  const y=i%2?1750:650;
  return {B:1200,H:y,P:y,spread:25,weight:1,y};
});

test('three direct predictions preserve B exactly and spread uses population variance',()=>{
  const v=signals({B:1200,H:1137,P:1250,direct:[900,1200,1500]});
  assert.deepEqual(v,{B:1200,H:1137,P:1250,spread:Math.sqrt(60000)});
  assert.throws(()=>signals({...v,B:1199,direct:[900,1200,1500]}));
});

test('weighted percentiles, conservative equal-weight calibration and unsupported mass',()=>{
  const a=Array.from({length:10},(_,i)=>({value:i,w:1}));
  assert.equal(quantile(a,.9),8);
  assert.equal(quantile(a,.9,true),9);
  assert.equal(quantile([{value:5,w:1},{value:-10,w:3}],.75),-10);
  assert.throws(()=>quantile(a.slice(0,8),.9,true));
  assert.throws(()=>quantile([{value:5,w:0}],.1));
});

test('anchoring, additive correction and outward rounding retain the estimate without clipping',()=>{
  const v=project(1207,950,1750);
  assert(v.shown);
  assert.equal(project(1207,949.99,1750).shown,false);
  assert.deepEqual(project(1207,1200,1210,-100),
    {B:1207,lo:1207,hi:1207,lower:1200,upper:1250,shown:true});
  assert.equal(project(400,0,500,1).lower,-50);
  assert.equal(project(2410,2010,2499,2).upper,2550);
});

test('held-out rating and design weight are never read while making that fold’s ranges',()=>{
  const rows=fake(),baseline=rotation(rows,0);
  let protectedRows=0;
  const guarded=rows.map((row,i)=>{
    if(fold(i)!==0)return row;
    protectedRows++;
    return {...row,get y(){throw Error('Label leak')},get weight(){throw Error('Sampling weight leak')}};
  });
  assert.equal(protectedRows,baseline.part.n);
  assert(protectedRows>0);
  assert.deepEqual(rotation(guarded,0),baseline);
  assert.deepEqual(rotation(rows.map((r,i)=>fold(i)===0?{...r,y:1999,weight:10000}:r),0),baseline);
});

test('out-of-fold disagreement locates the correct tail on an artificial example',()=>{
  const rows=fake(1000);
  const a=rotation(rows,0);
  assert(a.part.fit>=500&&a.part.n>0);
  for(const {i,control,candidate} of a.values){
    assert.equal(fold(i),0);
    assert.equal(candidate.B,1200);
    assert.deepEqual([control.lo,control.hi],[650,1750]);
    assert.deepEqual([candidate.lo,candidate.hi],i%2?[1200,1750]:[650,1200]);
  }
});

test('interval score penalizes very broad ranges and misses in either direction',()=>{
  assert.equal(score(1100,900,1300),400);
  assert.equal(score(900,900,1300),400);
  assert.equal(score(890,900,1300),600);
  assert.equal(score(1310,900,1300),600);
  assert(score(1100,0,2500)>score(1100,900,1300));
});

test('all histories count and sparse support is distinct from coverage and width failures',()=>{
  const good={B:1200,y:1170,weight:1,candidate:project(1200,1000,1300)};
  const broad={...good,candidate:project(1200,200,2200)};
  const missed={...good,y:950};
  const sparse=evaluate(Array(45).fill(good),'candidate');
  assert.equal(sparse.status,'unresolved');
  assert.deepEqual(sparse.failures,[]);
  const wide=evaluate(Array(150).fill(broad),'candidate');
  assert.equal(wide.sampled.displayed.coverage,null);
  assert.equal(wide.support,false);
  assert.equal(wide.sampled.all.coverage,1);
  assert(wide.failures.includes('weighted.width')&&wide.failures.includes('sampled.availability'));
  const failed=evaluate([...Array(80).fill(good),...Array(20).fill(missed)],'candidate');
  assert.equal(failed.status,'failed');
  assert.equal(failed.sampled.raw.below,20);
  assert.equal(failed.weighted.displayed.coverage,.8);
  assert.equal(evaluate(Array(100).fill(good),'candidate').status,'passed');
});

test('outward rounding cannot hide raw misses and high displayed coverage cannot hide low availability',()=>{
  const narrow={B:1200,y:1050,weight:1,candidate:project(1200,1051,1300)};
  const rounded=evaluate(Array(100).fill(narrow),'candidate');
  assert.equal(rounded.sampled.all.coverage,1);
  assert.equal(rounded.sampled.raw.coverage,0);
  assert.equal(rounded.status,'failed');
  const shown={...narrow,y:1200};
  const broad={...shown,candidate:project(1200,750,1600)};
  const limited=evaluate([...Array(100).fill(shown),...Array(101).fill(broad)],'candidate');
  assert(limited.support&&limited.sampled.gates.width&&limited.sampled.gates.displayed);
  assert.equal(limited.sampled.gates.availability,false);
  assert.equal(limited.status,'failed');
});

test('rotations cover all players once, reports retain weights, hidden beginners and uncertainty',()=>{
  const rows=fake();
  for(const row of rows)if(row.y>1000)row.weight=3;
  const {parts,values}=ranges(rows);
  assert.equal(parts.reduce((s,p)=>s+p.n,0),rows.length);
  assert(parts.every(p=>p.fit+p.cal+p.n===rows.length));
  const result=report(rows,values,100);
  assert.deepEqual(result,report(rows,values,100));
  assert.equal(result.tables.hidden.players,250);
  assert.equal(result.tables.general.candidate.weighted.all.mass,1000);
  assert.equal(result.tables.general.candidate.sampled.all.mass,500);
  assert.equal(result.tables.general.candidate.sampled.all.wilson.high,1);
  assert.equal(result.gates.candidate.pass,false);
  assert.equal(result.utility,false);
});
