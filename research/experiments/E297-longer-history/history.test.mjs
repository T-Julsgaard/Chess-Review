import test from 'node:test';
import assert from 'node:assert/strict';
import {input,features} from './features.mjs';
import {partition,vector,applyFold} from './model.mjs';
import {concordance,interval,assess} from './metrics.mjs';
import {Chess} from '../../../lib/chess.js';

const fixture=()=>Array.from({length:160},(_,i)=>({
  target:600+i*5,fold:i%5,sample:i<120?'general':'below',
  series:Array.from({length:6},(_,j)=>({plain:700+4*i+j,timed:760+3*i+j,rich:{x:i+j}}))
}));
test('only board inputs and frozen timed signal differ across clock routes',()=>{
  const moves=['e2e4','e7e5','g1f3','b8c6'];
  const game={moves,focal:'one',timeControl:'180+0',players:[{id:'one',color:'w',rating:700}],clock:null,result:'1-0'};
  const [clean]=input([game]);
  assert.deepEqual(clean,{moves,timeControl:'180+0',color:'w',clock:null});
  const fit={index:{line:{},single:{},sequence:{},local:{}},plain:{constant:500},timed:{constant:700}};
  const plain=features(Chess,fit,clean);
  assert.equal(plain.timed,500);
  const timed=features(Chess,fit,{...clean,clock:[180,180,178,177]});
  assert.equal(timed.timed,700);assert.deepEqual(timed.rich,plain.rich);
});
test('no later games, clocks, or held-out labels enter first-three plain predictions',()=>{
  const rows=fixture(),before=vector(rows[0].series,3,'plain');
  for(const [i,x] of rows[0].series.entries()){
    x.timed=-1;
    if(i>2)x.plain=500;
  }
  assert.deepEqual(vector(rows[0].series,3,'plain'),before);
  const baseline=applyFold(rows,0,6,'timed');
  for(const r of rows.filter(x=>x.fold===0))r.target=3000;
  assert.deepEqual(applyFold(rows,0,6,'timed'),baseline);
  const p=partition(rows,0,6,'timed');
  assert.equal(p.fit.length,96);assert.equal(p.risk.length,128);
  assert(p.risk.every(x=>[0,200].includes(x.ratingTarget)));
});
test('only clear gaps enter AUC, all decisions enter action accounting',()=>{
  const a=[0,25,100,150].map((gap,i)=>({target:800,base:800+gap,score:[.9,.9,.9,1][i]}));
  assert.deepEqual(concordance(a,'score'),{over:2,alreadyLow:1,auc:.75});
  const r=assess(a,'score',.9);
  assert.equal(r.cuts,4);assert.equal(r.harmful,1);assert.equal(r.crossings,1);
  assert.equal(r.helped,2);assert.equal(r.worse,2);assert.equal(r.harmPoints,100);
  assert.equal(assess(a,'score',.95).cuts,1);
  assert.deepEqual(interval([1,1]),{players:2,gain:1,lower:1,upper:1});
});
