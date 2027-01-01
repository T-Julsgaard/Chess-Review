import test from 'node:test';
import assert from 'node:assert/strict';
import {fitOnly} from '../E378-grid-bound/study.mjs';
import {pinball,objective,fit,forecast,columns,train,taus} from './quantile.mjs';
import {variation,rotation,crossfit,fold,report,score} from './tails.mjs';

const near=(x,y,e=1e-10)=>assert(Math.abs(x-y)<e);
const block=()=>{throw Error('forbidden input');};
function synthetic(n){
  let x=101;
  const rand=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
  return Array.from({length:n},()=>{
    const B=750+1250*rand(),H=B+500*rand()-250;
    const spread=3*rand(),weakest=Math.log1p(Math.floor(30*rand())),share=rand();
    const y=Math.round(B+(H-B)*.25+(60+120*spread)*(rand()-.5));
    return {sample:'general',B,H,spread,weakest,share,y};
  });
}

test('tails are signed, crossings stay visible, and raw scores use no extension',()=>{
  near(pinball(-20,.05),19);near(pinball(20,.05),1);
  near(pinball(-20,.95),1);near(pinball(20,.95),19);
  const x=score({B:900,y:925},{control:[35,40],candidate:[35,20]});
  near(x.control.lower,9.5);near(x.control.upper,.75);
  assert.equal(x.candidate.crossed,1);
  assert.equal(x.candidate.above,1);assert.equal(x.candidate.below,1);
});

test('smoothed mean gradient and Hessian match finite differences for both tails',()=>{
  const X=[[1,0],[1,.5],[1,-.5],[1,.2]],z=[.009,.005,-.001,.03],b=[.006,-.003];
  for(const t of taus){
    const a=objective(X,z,b,t);
    for(let i=0;i<2;i++){
      const delta=d=>objective(X,z,b.map((v,j)=>v+(j===i?d:0)),t);
      const h=1e-7,plus=delta(h),minus=delta(-h);
      near(a.gradient[i],(plus.value-minus.value)/(2*h),1e-8);
      for(let j=0;j<2;j++)near(a.hessian[i][j],(plus.gradient[j]-minus.gradient[j])/(2*h),1e-7);
    }
  }
});

test('refuse unconverged fits, handle ties, redundant features and extreme logits',()=>{
  const X=[[1,7,7],[1,7,7],[1,7,7]],z=[0,0,0];
  for(const tau of taus){
    assert.throws(()=>fit(X,z,tau,0),/Nonconverged/);
    const m=fit(X,z,tau);
    assert(m.gradient<=1e-8&&m.iterations>0);
    assert(m.trainSmooth>=m.trainPinball&&m.trainSmooth-m.trainPinball<=Math.log(2));
    assert(Number.isFinite(objective(X,[1e5,-1e5,0],[0,10,10],tau).value));
  }
  assert.throws(()=>fit(X,[0,0,NaN],.05));
});

test('analytic fit converges at full synthetic training size on both designs',()=>{
  const rows=synthetic(8000);
  for(const arm of [false,true]){
    const f=train(rows,arm);
    assert.equal(f.input.means.length,arm?14:11);
    for(const result of f.fits){
      assert(result.gradient<=1e-8&&result.iterations<=80&&result.trainPinball>=0);
      assert(result.trainSmooth-result.trainPinball<=Math.log(2));
    }
    const a=forecast(rows[0],f);
    assert.deepEqual(a,forecast(rows[0],JSON.parse(JSON.stringify(f))));
  }
});

test('reconstruct exact support, including zero and invalid counts',()=>{
  const row={direct:[700,800,900],q:[{n:10},{n:30},{n:15}],
    x:{single:[0,12,10].map(v=>({eligibleCount:Math.log1p(v)}))},
    get y(){return block();},get P(){return block();}};
  const x=variation(row);
  near(x.share,22/55);near(x.weakest,0);near(x.spread,Math.log1p(Math.sqrt(2/3)));
  row.x.single[0].eligibleCount=Math.log1p(11);
  assert.throws(()=>variation(row));
  row.x.single[0].eligibleCount=Math.log1p(2.4);
  assert.throws(()=>variation(row));
  row.x.single[0].eligibleCount=null;
  assert.throws(()=>variation(row));
});

test('calibration objects are dropped by role and training never sees held outcomes',()=>{
  const sample=synthetic(320);
  assert.equal(fitOnly([{role:'cal',get y(){return block();}},{role:'fit'}]).length,1);
  const a=rotation(sample,0);
  let held=0;
  for(const [i,r] of sample.entries())if(fold(i)===0){
    Object.defineProperty(r,'y',{get:block});held++;
  }
  const b=rotation(sample,0);
  assert.deepEqual(a.model,b.model);assert.deepEqual(a.scores,b.scores);
  assert.equal(held,b.scores.length);
  assert.equal(columns({B:1200,H:1000,get spread(){return block();},get y(){return block();}},false).length,11);
});

test('supplements cannot change fitted models, folds, natural forecasts or intervals',()=>{
  const rows=synthetic(220),extra={...rows[40],sample:'below',y:650};
  const items=[extra,...rows];
  const a=crossfit(rows),b=crossfit(items);
  assert.deepEqual(a.models,b.models);assert.deepEqual(a.out,b.out);
  assert.equal(b.supplemental.length,1);
  const expected=b.models.reduce((s,f)=>s+forecast(extra,f.candidate)[0],0)/5;
  assert.equal(b.supplemental[0].candidate[0],expected);
  assert.deepEqual(report(rows,a,50).tables.general,report(items,b,50).tables.general);
});

test('fixed mix resamples paired players, tracks both tails and abstains on sparse groups',()=>{
  const data=[700,910,1150,1590,1920,2230].flatMap(y=>
    Array.from({length:50},()=>({B:y,y,sample:'general'})));
  // A fixed five-point saving on each tail has a degenerate paired interval.
  const out=data.map(()=>({control:[-100,100],candidate:[0,0]}));
  const result=report(data,{out,supplemental:[]},200);
  assert(result.screen.pass&&result.screen.intermediateLimits);
  const gains=result.tables.under2000.gains;
  for(const k of ['point','lower','upper'])near(gains.joint[k],10);
  const sparse=report(data.slice(1),{out:out.slice(1),supplemental:[]},200);
  assert.equal(sparse.tables.below.gains.joint.lower,null);
  assert.deepEqual(sparse.screen.unresolved,['below']);
  assert(!sparse.screen.pass);
  out[110]={control:[0,0],candidate:[500,0]};
  assert(report(data,{out,supplemental:[]},200).screen.failures.includes('midLow lower'));
});
