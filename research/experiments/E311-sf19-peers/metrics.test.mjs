import test from 'node:test';
import assert from 'node:assert/strict';
import {fit,measures,decisions} from './model.mjs';
import {interval,pairsReport} from './metrics.mjs';
const m=(bestExpected,played,quality)=>({bestExpected,played,quality,eligible:true,loss:bestExpected-played});
const sample=(cut=10,tail=4)=>[...Array(cut-1).fill(m(.5,.5,90)),m(.5,0,0),...Array(tail).fill(m(0,0,100))];
test('ending retains the decisive error and skips only a qualifying suffix',()=>{
  const q=measures(sample());
  assert.equal(q.cut,10);assert.equal(q.ending,81);
  assert(q.accuracy>q.ending);
  assert.equal(measures(sample(9)).trim,false);
  assert.equal(measures(sample(10,3)).trim,false);
  assert.equal(measures([...sample(),m(.3,.3,80)]).trim,false);
  assert.equal(measures(sample(12,4)).trim,true);
});
test('fit binds the same peers to each quality and rejects validation',()=>{
  const a={role:'train',rating:1000,q:measures(sample())};
  const models=fit([a]);
  assert.equal(models.ending.peers[0].quality,81);
  assert.equal(models.accuracy.peers[0].quality,a.q.accuracy);
  assert.throws(()=>fit([a,{...a,role:'validation'}]));
});
test('restricted centipawn loss can exist at zero WDL',()=>{
  const packed=[[['a2a3',-500,null,0,0,1000],['b2b3',-1000,null,0,0,1000]]];
  const [a]=decisions(packed,[{ply:0,legal:2}],['b2b3'],{outcome:{slopePerPawn:.2},choice:{temperature:20}});
  assert.equal(a.loss,0);assert(a.quality<100);
});
test('equal rounded estimates count half, player pairs stay together',()=>{
  const row=shown=>({account:1000,moves:1100,shipped:{shown},wdl:{shown},accuracy:{shown},ending:{shown}});
  const r=pairsReport([[row(5),row(5)],[row(10),row(0)]]);
  assert.equal(r.ending.rate,.75);assert.equal(r.moves.rate,.5);
  assert.deepEqual(interval([0,0],4),{gain:0,lower:0,upper:0});
});
