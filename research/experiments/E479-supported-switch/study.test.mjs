import test from 'node:test';
import assert from 'node:assert/strict';
import {cut,divided,assignBlock,route,difference,breakdown} from './switch.mjs';

const part=(n,b=.5,q=80)=>Array.from({length:n},()=>[b,q]);
const game=(a,b,p=.91)=>({type:'split',ranks:a==null?null:{moves:{minimum:a}},
  balanced:b==null?null:{moves:{minimum:b}},signal:{moves:{p}},switches:{moves:{}},
  flags:{moves:{combined:{baseline:Number(p>=.9),minimum:Number(a>=.9)}}}});
test('deterministic cut handles odd, short, one-sided and support boundary cases',()=>{
  assert.equal(cut(part(21)),10);
  assert.equal(cut(part(19)),null);
  assert.equal(cut([...part(10),...part(30,1)]),null);
  assert.equal(cut([...part(5,.1),...part(10,.95),...part(5,.1)]),10);
  assert.equal(cut([...part(16),...part(24,1)]),10);
  assert.equal(cut([...part(24,1),...part(16)]),30);
});
test('all decisions contribute even when the contested decisions are shifted',()=>{
  const h=divided([...part(10,.5,90),...part(6),...part(24,1)],85);
  assert.equal(h.i,10);assert.equal(h.scores.first,90);
  assert.equal(h.scores.second,80);assert.equal(h.scores.minimum,80);
});
test('whenever the chronological split qualifies a balanced one exists',()=>{
  for(let n=20;n<60;n++)for(let j=0;j<=n-10;j++){
    const a=[...part(j,1),...part(10),...part(n-j-10,1)];
    const k=Math.floor(n/2),c=x=>x.filter(v=>v[0]<.95).length;
    if(c(a.slice(0,k))>=5&&c(a.slice(k))>=5)assert.notEqual(cut(a),null);
  }
});
test('fallback preserves the whole flag and an unavailable new rank never votes',()=>{
  const f=(a,b,p)=>route(game(a,b,p),'moves','combined');
  assert.equal(f(null,null).chrono,1);assert.equal(f(null,null,.89).balanced,0);
  assert.equal(f(null,.89).chrono,1);assert.equal(f(null,.89).balanced,0);
  assert.equal(f(.89,null).balanced,1);assert.equal(f(.89,null).group,'lost');
  const g=game(.99,.99);g.type='mate';assert.equal(route(g,'moves','combined').group,'outside');
});
test('controls retain fallback, common support and outcome-blind tie credit',()=>{
  const list=[game(.92,.93,.91),game(.92,.88,.87),game(null,.97,.99),game(null,null,.90)];
  assignBlock(list,'moves','combined');
  const f=k=>list.map(g=>g.switches.moves.combined[k]);
  assert.deepEqual(f('chronoCommon'),[.5,.5,0,0]);assert.deepEqual(f('balancedCommon'),[1,0,0,0]);
  assert.deepEqual(f('chronoControl'),[1,1,1,1]);assert.deepEqual(f('balancedControl'),[1,0,1,1]);
});
test('coverage partitions add up independently for cleaner, worse and outside games',()=>{
  const a=game(.89,.95,.93),b=game(null,.97,.8),c=game(null,null,.99),d=game(null,null,.8);
  d.type='mate';
  const list=[a,b,c,d],pairs=[{pair:[a,b]},{pair:[d,c]}];
  assignBlock(list,'moves','combined');
  const get=g=>g.switches.moves.combined;
  const parts=breakdown(list,pairs,get,k=>g=>get(g)[k]??0);
  assert.deepEqual(parts.both.baseline,{flags:1,cleaner:1,worse:0});
  assert.deepEqual(parts.new.balanced,{flags:1,cleaner:0,worse:1});
  assert.equal(parts.neither.chrono.worse,1);assert.equal(parts.both.chrono.cleaner,0);
  assert.equal(parts.lost.n,0);
});
test('zero net can hide lost and gained pair evidence',()=>{
  const pairs=[[[1,0],[0,1]],[[0,1],[1,0]]].map(pair=>({pair,weight:1,stratum:'a'}));
  const result=difference(pairs,g=>g[0],g=>g[1],479);
  assert.equal(result.delta,0);assert.equal(result.improved,1);assert.equal(result.worsened,1);
  assert.deepEqual(result.ci,[-2,2]);
});
