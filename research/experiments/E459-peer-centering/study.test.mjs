import test from 'node:test';
import assert from 'node:assert/strict';
import {contextualRating} from '../../../lib/public-scoring.js';
import {soften} from '../E313-narrow-peers/model.mjs';
import {geometry,reference,estimate,local} from './centering.mjs';
import {deciles} from './audit.mjs';

const games=(values,n)=>values.flatMap(rating=>Array.from({length:3*n},()=>({rating,weight:1,quality:rating/100})));
test('three sides from one player count as one under equal weights',()=>{
  const peers=games([800],10),normalized=peers.map(()=>1/30);
  const x=geometry(peers,600,{normalized,effectiveSides:30,supported:true},true);
  assert(Math.abs(x.players-10)<1e-10);
  assert.equal(x.local,30);assert(Math.abs(x.weight-1)<1e-10);
  assert.equal(geometry(peers,599,{normalized,effectiveSides:30},false).local,0);
});
test('targets must be bracketed by observed ratings',()=>{
  const solve=reference(games([400,900],25));
  for(const y of [399,400,900,3200])assert.equal(solve(y).reason,'outside');
});
test('many distant games cannot supply local support',()=>{
  const r=reference(games([500,1500],100))(1000);
  assert.equal(r.reason,'distant');assert(r.info.sides>500);
  assert.equal(r.info.weight,0);
});
test('sparse distinct players withheld despite adequate side counts',()=>{
  const r=reference(games([800,900],5))(850);
  assert.equal(r.reason,'sparse');assert(r.info.supported);
});
test('a shifted center matches the target and retains the actual rating in conversion',()=>{
  const peers=games([500,600,700,1400],35);
  const model={peers,bandwidth:200};
  const {original,dist,adjusted}=local(575,model,reference(peers));
  assert(original.mean>575);assert.equal(adjusted.reason,null);
  assert(Math.abs(adjusted.info.mean-575)<1e-6&&adjusted.center<575);
  const base=contextualRating(575,6,20,model),actual=estimate(575,6,'quality',peers,dist);
  assert.equal(actual.percentile,base.percentile);assert.equal(actual.raw,soften(575,base.rating));
  const other=estimate(575,6,'quality',peers,adjusted.dist);
  assert(other.raw>actual.raw);
});
test('uniform deciles have zero empirical boundary error',()=>{
  assert.equal(deciles(Array.from({length:10},(_,i)=>(i+.5)/10)),0);
  assert(deciles([.5,.5,.5])>0);
  assert.throws(()=>deciles([]));
});
