import test from 'node:test';
import assert from 'node:assert/strict';
import {blend,control,grid,select,signals} from './candidate.mjs';
import {expand,lookup} from './peers.mjs';
import {localRank} from '../E289-beginner-validation/candidate.mjs';

test('development rejects test data and controls cannot use labels or the augmented classifier',()=>{
  const r={source:'test',rating:500,sf19:{plain:1200,strength:1190},board:{plain:850,timed:760},risk:.6};
  assert.throws(()=>select([r],'sf19'));
  const signal=signals(r,'sf19');
  assert.deepEqual(signals({...r,rating:2300,extraRisk:1,stratum:'middle'},'sf19'),signal);
  assert.deepEqual(blend(signal,control),{plain:1200,timed:1190});
  assert.equal(grid().length,240);
  for(const opt of grid()){
    const out=blend(signal,opt);
    assert(out.plain>=400&&out.timed>=400&&Math.abs(out.plain-out.timed)<=100.000001);
    assert.equal(out.plain,blend({...signal,strength:1150,board:{plain:850,timed:3000}},opt).plain);
    assert.deepEqual(blend({...signal,plain:1950,strength:2000},opt),{plain:1950,timed:2000});
  }
});

test('strong corrections require joint evidence and the clock is bounded',()=>{
  const signal={plain:1050,strength:1000,board:{plain:900,timed:50},risk:.65};
  const opt={...control,cut:350,gate:.25};
  assert.equal(blend(signal,opt).plain,700);
  for(const weaker of [{risk:.2},{board:{plain:1300,timed:1400}}])
    assert.equal(blend({...signal,...weaker},opt).plain,1050);
  assert.equal(blend(signal,{...opt,weight:.75}).timed,487.5);
});

test('two-curve extension keeps ties and mixes distributions before calculating CRPS',()=>{
  const row=(rating,quality)=>({rating,sf19:{quality},sf18:{quality:-.5},source:'reference'});
  const old=Array.from({length:185},()=>row(1000,-.8));
  const added=Array.from({length:190},()=>row(950,-.2));
  assert.throws(()=>expand(old,[{...added[0],source:'test'}]));
  const db=expand(old,[...added,row(1000,-.1)]);
  assert.equal(db.rows.length,375);
  const score=lookup(db,'sf19'),half=score(950,-.5);
  assert.equal(half.local.n,185);
  assert.equal(half.local.rank,localRank(old.map(r=>({rating:r.rating,quality:r.sf19.quality})),950,-.5).rank);
  assert(Math.abs(half.expanded.rank-.5)<1e-10);
  assert(Math.abs(half.expanded.crps-15)<1e-10);
  assert.equal(half.expanded.radius,25);
  assert.equal(score(900,-.2).expanded.n,190);
  assert.equal(score(900,-.2).expanded.rank,.5);
  for(const e of ['sf18','sf19'])for(const y of [1000,1050,2400]){
    const {expanded,local}=lookup(db,e)(y,-.5);
    assert.deepEqual(expanded,local);
  }
});
