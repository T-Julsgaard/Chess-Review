import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {measure,projection,prepare,foldFit} from './ranges.mjs';
import {checks,difference,paired} from './compare.mjs';

test('nearest admissible endpoints including ties, crossing and truncation',()=>{
  for(const B of [-1,24,25,1030,4960,5000]){
    const p=display(B);
    for(const pred of [[-500,5100],[1250,950],[0,900],[975,1125],[975,1900],[0,0],[4200,4810]]){
      const valid=[];
      for(let l=0;l<=p;l+=50)for(let u=p;u<=5000;u+=50){
        if(u-l<=800)valid.push({l,u,d:(l-pred[0])**2+(u-pred[1])**2});
      }
      valid.sort((a,b)=>a.d-b.d||(a.u-a.l)-(b.u-b.l)||a.l-b.l);
      assert.deepEqual(projection(B,pred),[valid[0].l,valid[0].u]);
    }
  }
  assert.deepEqual(projection(1000,[975,1025]),[1000,1000]);
  assert.throws(()=>projection(1000,[NaN,5]));
});

test('directional misses and interval score include boundary equality',()=>{
  const score=y=>measure({B:950,y},[800,1200]);
  assert.equal(score(800).cover,1);assert.equal(score(1200).cover,1);
  assert.equal(score(799).score,420);assert.equal(score(1201).high,1);
  assert.equal(score(795).low,1);
  const x=measure({B:950,y:950},[1500,800]);
  assert.equal(x.cross,1);assert.equal(x.outside,1);
  assert.equal(x.combined,665);assert.equal(x.width,0);
});

test('alignment, unavailable clocks and invalid feature rejection',()=>{
  const person={i:1,y:800,B:900,H:750,cell:'900:750:180+0',fold:1,x:[0,0,0,0,0,0,0,180,0]};
  const a=prepare([person],[[1,'missing']]);
  assert.equal(a.rows[0].extra,null);
  assert.equal(a.invalid.missing,1);
  const b=prepare([person],[[1,Array(12).fill(0)]]);
  assert.equal(b.rows[0].extra.length,25);
  assert.throws(()=>prepare([person],[[2,'missing']]));
  assert.throws(()=>prepare([person],[[1,Array(12).fill(NaN)]]));
  assert.throws(()=>prepare([{...person,cell:'invalid'}],[[1,'missing']]));
});

test('held labels, missing timing and cells never leak into fitting',()=>{
  const rows=Array.from({length:100},(_,i)=>({i,cell:i%5,fold:i%5,B:1200,y:900+7*i,
    core:[i%7],extra:i? [i%7,i%3]:null}));
  const ref=foldFit(rows,0);
  assert.deepEqual(ref.held[0].control,ref.held[0].candidate);
  assert.deepEqual(ref.proof,foldFit(rows.map(r=>r.fold?r:{...r,y:200}),0).proof);
  assert.throws(()=>foldFit(rows.map(r=>r.i===1?{...r,cell:0}:r),0));
});

const rows=[650,900,1100,1500,1900,2100].map(y=>{
  const a=measure({B:1100,y},[1000,1500]),b=measure({B:1100,y},[900,1200]);
  return {y,a,b,supported:true};
});
test('paired resampling keeps strata, new and resolved suggestions separate',()=>{
  const report=paired(rows,50);
  assert.equal(report.midLow.changes.newPossible.count,1);
  assert.equal(report.midLow.changes.newEntire.count,0);
  assert.equal(report.midHigh.changes.newMiss.count,1);
  assert.equal(report.lower.changes.resolvedMiss.count,1);
  assert.equal(report.all.changes.coverage.mean,0);
  assert.equal(report.under2000.n,5);
  assert.equal(report.under2000.changes.score.lower,report.under2000.changes.score.upper);
  assert.deepEqual(report,paired(rows,50));
  const {a,b}=rows[2];assert.equal(difference(b,a)[6],1);
  const both=paired([...rows,{...rows[2],a:b,b:a}],50).midLow;
  assert.equal(both.changes.newPossible.count,1);
  assert.equal(both.changes.resolvedPossible.count,1);
});

test('checks fail independently for sparse bands, coverage, cost and new suggestions',()=>{
  const result=checks(paired(rows,50));
  assert(!result.pass);
  assert.equal(result.sparse.length,6);
  for(const f of ['below coverage','midHigh score','midHigh more suggestions'])assert(result.failures.includes(f));
});
