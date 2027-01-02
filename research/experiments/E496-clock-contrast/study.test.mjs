import test from 'node:test';
import assert from 'node:assert/strict';
import {contrast,assign,match,evaluate} from './contrast.mjs';

const r=(i,z={})=>({i,fold:0,B:1220,H:975,R:1200,S:1200,T:1150,clock:true,
  values:{full:1150},shift:i%2?1:-1,fraction:-.05,eligible:true,y:1100,delta:50,...z});
const differences=a=>a.map(v=>({plain:{rank:1200},pace:{rank:1200+v}}));
test('median signed differences use paired models and resist an outlier',()=>{
  const t=contrast(r(0),{i:0,R:1202},differences([15,-800,6,-2]));
  assert.equal(t.shift,2);
  assert.equal(t.single,-2);
  assert.equal(assign(t,'shift',true),1200);
  assert.equal(assign(t,'single',false),1150);
  assert.equal(assign({...t,shift:0},'shift',true),1150);
});
test('clock fallback and nonpartial decisions remain unchanged',()=>{
  const t=r(0,{clock:false});
  assert.equal(contrast(t,t,differences([0,0,0,0])).shift,0);
  assert.throws(()=>contrast(t,t,differences([0,0,1,0])));
  assert.equal(assign({...t,shift:10},'shift',true),1150);
  for(const k of ['shift','all','bound','single'])assert.equal(assign(r(1,{eligible:false}),k,true),1150);
});
test('policy uses forecasts only and the bound can use hindsight',()=>{
  const a=r(1),b=r(1,{y:1300});
  assert.equal(assign(a,'shift',true),assign(b,'shift',true));
  assert.equal(assign(a,'bound',true),1150);
  assert.equal(assign(b,'bound',true),1200);
  assert.equal(assign(r(1,{y:1175}),'bound',true),1150);
});
test('exact groups, tight margins and disjoint closest matching',()=>{
  const rows=[r(1),r(2,{B:1260}),r(4,{B:1230}),r(6,{fraction:-.16}),
    r(8,{fold:1}),r(10,{H:920}),r(12,{B:1350}),r(14,{clock:false}),r(16,{eligible:false})];
  const ids=x=>match(x).map(p=>p.map(t=>t.i));
  assert.deepEqual(ids(rows),[[1,4]]);
  assert.deepEqual(ids(rows.reverse().map(t=>({...t,y:2000,delta:-30}))),[[1,4]]);
});
test('discordance excludes ties and same direction, and requires support',()=>{
  const pair=[r(1,{delta:-5}),r(2)];
  const v=evaluate([pair,[r(1),r(2)],[r(1,{delta:0}),r(2)]]);
  assert.deepEqual([v.pairs,v.n,v.wins,v.same,v.tied,v.signal],[3,1,1,1,1,false]);
  assert(evaluate(Array(100).fill(pair)).signal);
  assert.equal(evaluate([]).signal,false);
});
