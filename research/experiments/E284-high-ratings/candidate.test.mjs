import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {position,book,enrich} from './style.mjs';
import {combine,adjust} from './candidate.mjs';

const moves='e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4 b8d7'.split(' ');
const clocks=moves.map((_,i)=>180-i);
test('clock masking and color isolation',()=>{
  const base=position(Chess,moves,'180+0',clocks),masked=position(Chess,moves,'180+0',null);
  const partial=position(Chess,moves,'180+0',clocks.map((v,i)=>i===9?null:v));
  assert.deepEqual(base.w,partial.w);
  assert(!partial.b.complete&&base.b.complete&&!masked.b.complete);
  for(const color of ['w','b']){
    assert.deepEqual(base[color].rich,masked[color].rich);
    assert(base[color].rich.castle>0);
    assert(Object.values(base[color].rich).every(Number.isFinite));
  }
  for(const k of Object.keys(base.w.keys))assert(!base.w.keys[k].some(x=>base.b.keys[k].includes(x)));
  assert.throws(()=>position(Chess,['a1a8'],'180+0',null));
});
test('leave-game-out features match a book rebuilt without that game',()=>{
  const {w,b}=position(Chess,moves,'180+0',null);
  for(const n of [0,1,2,20]){
    const rest=Array.from({length:n},()=>({...w,split:'train',ratingTarget:1400}));
    const target={...w,split:'train',ratingTarget:2700};
    const all=book([...rest,target,{...b,split:'train',ratingTarget:2600}]);
    const reduced=book([...rest,{...b,split:'train',ratingTarget:2600}]);
    assert.deepEqual(enrich(all,target,true).rich,enrich(reduced,target).rich);
    assert.throws(()=>book([{...target,split:'test'}]));
  }
});
test('symmetric bounded correction and exact fallback',()=>{
  for(const sign of [-1,1]){
    const value=1600+sign*1900,plain={value,center:1600};
    const prior={plain:1600,value:1700,used:true};
    const a=combine(prior,plain,null);
    assert.equal(adjust(1600,1600,1600),1600);
    assert(Math.abs(a.candidate-1600)<450);
    assert.equal(Math.sign(a.candidate-1600),sign);
    const opposite={value:3200-value,center:1600};
    assert.deepEqual(a,combine({...prior,used:false},plain,opposite));
    const timed=combine(prior,plain,opposite);
    assert.equal(Math.abs(timed.change),100);
  }
});
