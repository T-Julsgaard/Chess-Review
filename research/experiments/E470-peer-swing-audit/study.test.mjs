import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {soften} from '../E313-narrow-peers/model.mjs';
import {recoverGame,changes,pairsReport} from './swings.mjs';
function game(y,d){
  const rank=(anchor,gap,rms)=>{
    const p=1/(1+10**(-gap/400));
    const x=anchor+400/Math.log(10)*(Math.log(p)-Math.log1p(-p));
    const raw=rms?soften(anchor,x):x;
    return {percentile:p,raw,shown:display(raw)};
  };
  return {y,start:1200,rms:rank(y,d,true),peers:rank(y,d,false),
    rmsFixed:rank(1200,-d,true),peersFixed:rank(1200,-d,false)};
}
const actual=(y,d)=>recoverGame(game(y,d),'actual');
test('the 550 point boundary applies in both directions before rounding',()=>{
  for(const s of [-1,1]){
    assert.equal(soften(1200,1200+s*550),1200+s*300);
    const v=actual(1200,s*440);
    assert.equal(v.raw.flag,s);assert.equal(v.soft.flag,0);assert.equal(v.shown.flag,0);
    assert.equal(recoverGame(game(1200,s*600),'fixed').shown.flag,-s);
  }
});
test('separate grid rounding creates entries and the zero floor can erase lows',()=>{
  const games=[actual(1224,500),actual(1176,560),actual(224,-560)];
  const p=changes(games);
  assert.deepEqual(p.rounding.high,{before:1,after:2,kept:1,lost:0,new:1});
  assert.equal(p.rounding.low.lost,1);assert.equal(p.scale.high.lost,0);
});
test('count all nine joint cells once including two wrong-direction flags together',()=>{
  const a=[-600,0,600].map(d=>actual(1200,d));
  const result=pairsReport(a.flatMap(x=>a.map(y=>[x,y]))).stages.shown;
  assert.deepEqual(result.cells,Array(9).fill(1));assert.equal(result.opposite,5);
  assert.equal(result.agreement,.5);assert.equal(result.otherLow,3);assert.equal(result.cleanHigh,3);
  assert.equal(pairsReport([]).stages.raw.agreement,null);
});
test('reject fallback, corrupted stored displays and impossible ranks',()=>{
  for(const change of [{fallback:true},{shown:0},{percentile:0},{raw:0}]){
    const g=game(1400,320);
    Object.assign(g.peers,change);
    assert.throws(()=>recoverGame(g,'actual'));
  }
});
