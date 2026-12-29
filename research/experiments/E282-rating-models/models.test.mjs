import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {evidence,features} from './features.mjs';
import {distribution,fitPeers,shift,score,fitAdjustment} from './peers.mjs';
import {fitMoves,estimate,refit,movesGrid} from './moves.mjs';

const line='e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4 b8d7'.split(' ');
const quality={outcome:{slopePerPawn:.5},choice:{temperature:4}};
const rows=line.map(bestmove=>[{bestmove,score:{cp:20,wdl:[100,850,50]}}]);
test('all fits learn a synthetic signal, ignore labels at prediction and reject held-out rows',()=>{
  const train=Array.from({length:200},(_,i)=>({split:'train',ratingTarget:i<100?1300:1800,
    legacy:{x:i},rich:{x:i},clock:{seconds:i%2?null:5}}));
  assert.equal(estimate(fitMoves(train,{kind:'median'}),{}),1550);
  for(const settings of [refit('sf18'),refit('sf19'),...movesGrid]){
    const model=JSON.parse(JSON.stringify(fitMoves(train,settings)));
    assert(estimate(model,train[12])<estimate(model,train[163]));
    assert.equal(estimate(model,train[13]),estimate(model,{...train[13],ratingTarget:9999}));
    if(settings.clock)assert.equal(model.impute.seconds,5);
    assert.throws(()=>fitMoves([{...train[1],split:'test'}],settings));
  }
});
test('ten top decisions with no middle evidence are not treated as ten middle failures',()=>{
  const {w}=evidence(Chess,line,null,'180+2',rows,quality);
  const a=features(w,'180+2');
  assert.equal(a.n,10);
  assert.equal(a.legacy.middleTopRate,0);
  assert.equal(a.rich.middleSupport,0);
  assert.equal(a.rich.middleTop,1);
  assert.equal(a.sf18Quality,100);
  assert.equal(a.sf19Quality,100);
  assert.equal(a.clock.clockCoverage,0);
  assert.equal(a.clock.clockMean,null);
  const b=features(w.map(r=>({...r,top:false,loss:.4,quality:20,cpLoss:200})),'180+2');
  assert.deepEqual(a.context,b.context);
  assert.notDeepEqual(a.rich,b.rich);
});
test('increment is included and first move and negative durations excluded',()=>{
  const {w}=evidence(Chess,line.slice(0,5),[180,180,179,161,182],'180+2',rows.slice(0,5),quality);
  assert.deepEqual(w.map(r=>r.seconds),[null,3,null]);
});
test('weighted CRPS, ties, effective counts, training guard and rank pooling',()=>{
  const a=[0,10].map(quality=>({quality,rating:1500,split:'train',context:{x:1}}));
  const result=distribution(a,[1,1],10);
  assert.deepEqual(result,{crps:2.5,rank:.75,effective:2});
  assert.equal(distribution(a,[1,3],0).crps,5.625);
  assert.deepEqual(fitPeers(a)(a[1],{bandwidth:200,mix:1}),result);
  assert.throws(()=>fitPeers([{...a[0],split:'test'}]));
  assert(shift(result,10)>0&&shift(result,10)<shift(result,50));
  assert.equal(shift({...result,rank:.5},20),0);
});
test('future score uses fractional draws, monotone shrinkage and OOF training only',()=>{
  assert.equal(score(1500,1500,.5).logLoss,Math.log(2));
  assert.equal(score(1500,1500,.5).brier,0);
  const row={split:'train',outOfFold:true,shift:.5,rating:1500,opponent:1500,outcome:1};
  assert(fitAdjustment([row])>0);
  assert(fitAdjustment([{...row,outcome:0}])<1e-10);
  assert.throws(()=>fitAdjustment([{...row,outOfFold:false}]));
  assert.throws(()=>fitAdjustment([{...row,split:'validation'}]));
});
