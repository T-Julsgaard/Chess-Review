import test from 'node:test';
import assert from 'node:assert/strict';
import {contribution,transition,breakdown,table,summarize} from './leverage.mjs';

test('same deficit chosen on ties even when maximum weighted term differs',()=>{
  const moves=[[0,0],[.005,5],[.6,5],[.4,50]];
  const base=contribution(moves),learned=contribution(moves,[1,1,1,1,1,30]);
  for(const a of [base,learned]){
    assert.equal(a.i,1);assert.equal(a.peak,2);assert(a.other&&a.selected<a.share);
    assert.deepEqual(a.edited,[[0,0],[.005,100],[.6,5],[.4,50]]);
  }
  assert.equal(moves[1][1],5);
});
test('only part above the last knot counts toward the tail',()=>{
  assert(contribution([[.3,20]]).tail<1e-14);
  assert(contribution([[.3,19.99]]).tail>1e-6);
  assert(Math.abs(contribution([[.3,0]]).tail-.36)<1e-10);
  assert.equal(contribution([[.3,50],[.3,50]]).share,.5);
  assert.throws(()=>contribution([[0,40],[1,100]]));
});
test('separate losing a win to a tie from a full reversal',()=>{
  const t=transition([1,1,0,-1],[0,-1,1,0]);
  assert.equal(t.loss,2);assert.equal(t.gain,1);assert.equal(t.toTie,1);
  assert.equal(t.toLoss,1);assert.equal(t.delta,-.125);
  assert.throws(()=>transition([NaN],[0]));
});
test('shared-anchor and rounding effects have a telescoping sum',()=>{
  const stages=[.1,.2,.3,.2,-.1];
  const effects=Object.fromEntries(['percentile','quality','fixedRaw','raw','display'].map((k,i)=>[k,{delta:stages[i]}]));
  const x=breakdown(effects);assert(Math.abs(x.display+.3)<1e-10);
  assert.equal(x.quality,.1);assert(x.raw<0&&x.fixedRaw>0);
});
test('a change can vanish because the control changes',()=>{
  const one=v=>new Proxy({},{get:(_,key)=>({shown:key.startsWith('edit')?99:v})});
  const game=(a,b)=>({impact:{rms:one(a),learned:one(b)}});
  const t=table([[game(99,50),game(70,75)]],()=>5);
  assert.equal(t.edits.display.lossGone,1);assert.equal(t.effects.editDisplay.delta,0);
  assert.equal(t.effects.quality.delta,-1);
  assert.equal(table([],()=>1).effects.display.delta,null);
});
test('large display changes include threshold equality',()=>{
  const row=shown=>({shown});
  const v=summarize([{share:.5,selected:.2,tail:0,other:true,editDisplay:row(1250),
    display:row(950),editPercentile:row(80),percentile:row(55)}]);
  assert.equal(v.majority,0);assert.equal(v.up300,1);assert.equal(v.up25,1);
});
