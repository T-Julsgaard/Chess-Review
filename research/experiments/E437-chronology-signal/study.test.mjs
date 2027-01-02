import {test} from 'node:test';
import assert from 'node:assert/strict';
import {features,crossfit,compare} from './sequence.mjs';

const rows=Array.from({length:100},(_,i)=>{
  const t=(i%2?1:-1)*100;
  return {game:[1000-t,1000,1000+t],B:1000,H:975,pace:950,y:1000+t,start:1000,fold:i%5};
});
test('all six permutations keep the unordered controls fixed',()=>{
  const base=features(rows[0],null);
  const x=Array.from({length:6},(_,i)=>features(rows[0],i));
  assert.equal(new Set(x.map(v=>JSON.stringify(v))).size,6);
  assert(x.every(v=>v.slice(0,7).every((a,i)=>a===base[i])));
  assert.deepEqual(features(rows[0],0),features({...rows[0],y:0,pace:5000,start:-10},0));
});
test('held fold labels cannot change its own predictions',()=>{
  const original=crossfit(rows,'y',()=>0);
  const other=crossfit(rows.map(r=>r.fold?r:{...r,y:r.y+500}),'y',()=>0);
  assert.deepEqual(other.proof[0],original.proof[0]);
  for(let i=0;i<rows.length;i+=5)assert.equal(original.pred[i],other.pred[i]);
  assert.notEqual(original.digest,other.digest);
});
test('pure chronology signal recovered with constant unordered input',()=>{
  const a=crossfit(rows,'y',null),b=crossfit(rows,'y',()=>0);
  const v=compare(rows,'y',a.pred,b.pred,true);
  assert(v.every(r=>r.gain===100));
  assert.equal(crossfit(rows,'start',null).digest,crossfit(rows,'start',()=>0).digest);
});
test('permutation balance removes a synthetic timing signal',()=>{
  const a=crossfit(rows,'y',null);
  let i=0;
  const b=crossfit(rows,'y',()=>Math.floor(i++/2)%2?0:0.99);
  assert(compare(rows,'y',a.pred,b.pred,true).every(r=>r.gain===0));
});
test('ties in displayed rating are protected separately from raw changes',()=>{
  const r={...rows[0],B:1020,y:990};
  assert.equal(compare([r],'y',[1000],[960],true)[0].unsafe,1);
  assert.equal(compare([r],'y',[1000],[960],false)[0].unsafe,0);
});
test('incomplete fold coverage fails closed',()=>{
  assert.throws(()=>crossfit(rows.slice(0,4),'start',null));
})
