import test from 'node:test';
import assert from 'node:assert/strict';
import {agreement,variants,unsafe,limit,frontier,eligible} from './guard.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';

test('one outlier cannot authorize a change, two pairs and both histories can',()=>{
  const a=agreement(1200,1000,1075,[500,0,0]);
  assert.equal(a.down,0);
  const b=agreement(1200,1000,1075,[200,150,-20]);
  assert.deepEqual(b,{down:125,up:0});
  assert.deepEqual(agreement(1200,1000,1075,[-20,200,150]),b);
  assert.equal(agreement(1200,1000,1200,[500,300,800]).down,0);
  assert.equal(variants(1200,b,125).gate,1200);
  assert.equal(variants(1200,b,124).gate,1075);
  assert.equal(variants(1200,agreement(1200,1500,1425),0).gate,1425);
  assert.throws(()=>agreement(1200,1000,900,[50,50]));
});

const row=(base,down,y)=>({base,down,y,weight:1,role:'cal'});
test('safety includes rounded and raw ties, never learns from a held-out label',()=>{
  assert(unsafe(1024,970,1001));
  assert(unsafe(1000,999,1000));
  assert(!unsafe(1070,1040,1001));
  const rows=[row(1024,54,1001),row(1000,1,1000),row(1400,300,740)];
  assert.equal(limit(rows),54);
  assert.throws(()=>limit([{...rows[0],role:'test'}]));
});

test('optimistic bounds use all beginners, ties move together, confirmation needs support',()=>{
  const rows=[row(1100,150,650),row(650,0,720),row(1250,150,950),row(1000,100,1000),
    row(1200,100,1100),row(1600,0,1600),row(1900,0,1900)];
  assert.equal(frontier(rows).passed,0);
  const sample=Array.from({length:25},()=>rows).flat();
  const f=frontier(sample);
  assert.equal(f.threshold,100);
  assert.equal(f.allowed,50);
  assert.equal(f.prefixes,1);
  assert.equal(f.passed,1);
  assert.deepEqual(f.maximum,[75,150]);
  const a=audit(sample.map(r=>({...r,next:r.base-(r.down>100?r.down:0)})),10);
  assert(eligible(a,a).pass);
  assert(!eligible(a,a,true).pass);
  const unit={...a,below:{gain:{gain:151}}};
  assert.deepEqual(eligible(a,unit).beginnersMissed,['below']);
  const b=audit([...rows.map(r=>({...r,next:r.base})),{base:650,y:700,next:649,weight:0}]);
  assert(eligible(b).cuts);
});
