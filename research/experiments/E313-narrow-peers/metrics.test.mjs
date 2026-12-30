import test from 'node:test';
import assert from 'node:assert/strict';
import {weight,series,soften,qualities,trainPeers,measure} from './model.mjs';
import {classify} from './feedback.mjs';
import {ranking,diagnostics} from './metrics.mjs';
const m=(quality,bestExpected,played=bestExpected)=>({eligible:true,quality,bestExpected,played,
  top:quality===100,loss:bestExpected-played});
const base=Array(11).fill(m(80,.6,.5)),drop=m(0,.35,.10),zero=m(100,0);
test('taper widths and exact-zero diagnostic',()=>{
  assert.equal(weight(0,.05),0);
  assert(weight(.0005,.05)<.001);
  assert.equal(weight(.025,.05),.5);
  assert.equal(weight(.05,.05),1);
  assert.equal(weight(.05,.1),.5);
  const a=series([...base,m(100,.0005)]).at(-1);
  assert.equal(a.zeroTotal,12);
  assert.equal(a.afterTotal,12);
  assert(a.fiveTotal<11.001);
});
test('decisive trigger is immediate, local, and ends on recovery',()=>{
  const a=series([...base,drop,zero,m(100,.025),m(100,.05),zero]);
  assert.deepEqual(a.slice(-5).map(x=>x.afterTotal),[12,12,12.5,13.5,14.5]);
  assert.equal(a[11].after,a[12].after);
  assert.equal(a[11].after,a[11].five);
  assert.equal(series([...base,m(0,.35,.1005),zero]).at(-1).afterTotal,13);
  assert.equal(series([...base,m(0,.3495,0),zero]).at(-1).afterTotal,13);
});
test('top additions and compression preserve order at both boundaries',()=>{
  const rows=series([...base,drop,...[0,.0005,.025,.05,.1,1].map(b=>m(100,b))]);
  for(const k of ['five','ten','after','zero'])for(let i=12;i<rows.length;i++)assert(rows[i][k]>=rows[i-1][k]);
  const values=[1200,1449,1450,1460,1500,1550,1551,1800].map(v=>soften(1500,v));
  assert.deepEqual(values,[1325,1449.5,1450,1460,1500,1550,1550.5,1675]);
});
test('annotation prefilter excludes top, mates and nonzero WDL',()=>{
  const a=['a2a3',-964,null,0,0,1000],b=['h2h3',-1270,null,0,0,1000];
  assert.equal(classify([a],2),null);
  assert.deepEqual(classify([a,b],2),{finite:true,exact:true,excellent:true,trigger:true});
  assert.equal(classify([a,['a2a4',null,-1]],2).trigger,false);
  assert.equal(classify([a,['a2a4',-1270,null,0,1,999]],2).trigger,false);
});
test('matched-pair report handles rounded ties across all candidates',()=>{
  const v={shown:1000,raw:1000};
  const r={account:1000,moves:1000,wdl:v,accuracy:v,shipped:v,ending:v,smooth:v,reduced:v,ten:v,
    five:v,after:v,zero:v,fiveSoft:v,afterSoft:v,q:{}};
  assert.equal(ranking([[r,r]],true).fiveSoft.ending.gain,0);
  assert.equal(diagnostics([r]).afterSoft.same,1);
});
test('synthetic full game and prefix, plus train-only restriction',()=>{
  const moves=[...base,drop,zero,zero,zero,zero],q=qualities(moves);
  assert.equal(q.after,q.five);
  const rows=Array.from({length:50},(_,i)=>({role:'train',rating:1000+i,q}));
  const models=trainPeers(rows);
  assert.throws(()=>trainPeers([{...rows[0],role:'validation'}]));
  assert.equal(models.after.peers.length,50);
  const model={featureNames:['topRate'],center:[0],scale:[1],coefficients:[1000,1]};
  const cal={movesOnly:{sf19:{model}},context:{sf19:{model:models.wdl}}};
  const r=measure(moves.map((v,i)=>({...v,ply:1+2*i,legalChoices:20})),1000,models,cal,true);
  assert.equal(r.after.raw,r.prefix.after.raw);
  assert.equal(r.prefixChecks.tested,4);
  assert.equal(r.prefixChecks.fiveSoft,0);
  assert.equal(diagnostics([r]).after.changed,0);
});
