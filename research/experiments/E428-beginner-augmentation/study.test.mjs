import test from 'node:test';
import assert from 'node:assert/strict';
import {crossfit,percentile,design,arms} from './augment.mjs';
import {train,apply} from '../E414-single-player-rank/scale.mjs';
import {nested} from '../E418-switch-benefit/switch.mjs';

const levels=[600,915,1100,1450,1900,2100];
const gen=Array.from({length:180},(_,i)=>({i,fold:i%5,cell:i%5,extra:false,
  x:[i%7,i%3,i%9],B:1050+i,y:levels[i%6]+i%10,
  start:levels[i%6],H:840,timing:i%11?Array(12).fill(i%13):null}));
const extras=gen.filter(r=>r.start<1000).map(r=>({...r,i:r.i+180,extra:true,x:[r.i%19,3,7]}));
const all=gen.concat(extras);

test('general labels fix the percentile at and between ties and beyond both endpoints',()=>{
  const rank=percentile([20,30,10,20]);
  assert.deepEqual([5,10,15,20,25,30,35].map(rank),[0,.125,.25,.5,.75,.875,1]);
});

test('match starting stratum masses inside each fitting sample even after rating drift',()=>{
  const drift=all.filter(r=>r.fold!==3).map(r=>r.extra?{...r,y:2200}:r);
  for(const arm of arms){
    const {rows,base,counts}=design(drift,arm);
    assert.equal(base.length,gen.filter(r=>r.fold!==3&&r.timing).length);
    for(const [b,{n,all}] of Object.entries(counts)){
      const sample=rows.filter(r=>r.b===b);
      assert.equal(sample.length,['expanded','fixed'].includes(arm)?all:n);
      const mass=sample.reduce((s,r)=>s+r.weight,0);
      assert(Math.abs(mass-(['expanded','reweighted'].includes(arm)?all:n))<1e-8);
    }
    if(arm==='fixed')assert(rows.slice(base.length).every(r=>r.target===1&&r.weight===.5));
  }
});

test('reproduce both original rank and switch outputs including fallback',()=>{
  const forecasts=new Map();
  for(let k=0;k<5;k++){
    const {bundle}=train(gen.filter(r=>r.fold!==k),3);
    for(const r of apply(bundle,gen.filter(r=>r.fold===k)))forecasts.set(r.i,r);
  }
  const fitted=gen.map(r=>{
    const p=forecasts.get(r.i);
    return {...r,plain:p.plain.score,pace:p.pace.score};
  });
  const expected=nested(fitted,null,3).compact;
  assert.deepEqual(crossfit(all,'original',3).compact,expected);
  for(const arm of arms)assert.deepEqual(crossfit(gen,arm,3).compact,expected);
});

test('outer labels and strata cannot affect any nested fit or prediction in that fold',()=>{
  for(const arm of arms.slice(1)){
    const run=crossfit(all,arm,3);
    const changed=crossfit(all.map(r=>r.fold===2?{...r,y:725,start:900}:r),arm,3);
    assert.deepEqual(run.proof[2],changed.proof[2]);
    assert.equal(run.compact.length,gen.length);
    for(const [j,r] of run.compact.entries())if(!gen[j].timing){
      assert.equal(r.plain,r.pace);
      assert.deepEqual(r.decision.plain,r.decision.pace);
    }
  }
});

test('reject duplicate identities and cells split across folds including supplements',()=>{
  assert.throws(()=>crossfit([...all,all[0]],'fixed',3));
  assert.throws(()=>crossfit([...gen,{...extras[0],fold:1}],'fixed',3));
});
