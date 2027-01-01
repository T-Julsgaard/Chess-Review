import assert from 'node:assert/strict';
import test from 'node:test';
import {fold} from '../E380-tail-information/tails.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {evaluate} from '../E383-repeat-training/audit.mjs';
import {exchange,near,paired,contribution,attribution} from './order.mjs';
import {diagnose,safety,concordance,match} from './diagnose.mjs';
import {reconstruct,verifyValues,digest} from './replay.mjs';

test('foldwise forecasts retain each exact multiset, including ties',()=>{
  const C=[4,8,2,2,8,6],R=[1,4,7,5,3,7],folds=[0,1,0,1,0,1];
  Object.defineProperty(C,'rating',{get(){throw Error('labels forbidden');}});
  Object.defineProperty(R,'y',{get(){throw Error('labels forbidden');}});
  const {O,S}=exchange(C,R,folds);
  assert.deepEqual(O,[2,2,8,6,4,8]);
  assert.deepEqual(S,[3,7,1,4,7,5]);
  const tied=exchange([1,1,1,5],[11,12,13,14],[0,0,0,0]);
  assert.deepEqual(tied,exchange([1,1,1,5],[11,12,13,14],[0,0,0,0]));
  assert.equal(tied.spread.C.tiedPairs,3);
  assert.deepEqual(tied.S.slice().sort((a,b)=>a-b),[11,12,13,14]);
  assert.throws(()=>exchange([1,2],[1,NaN],[0,0]));
  assert.throws(()=>exchange([1,2],[1,2],[0,5]));
});

test('pure compression and pure ordering isolate opposite contributions',()=>{
  const n=80,folds=Array(n).fill(0);
  const y=Array.from({length:n},(_,i)=>1050+i);
  const gain=a=>paired(exchange(a,y,folds),y,80).general;
  const scale=gain(y.map(x=>2*x-1090));
  assert.equal(scale.order.mean,0);
  near(scale.total.mean,scale.distribution.mean);
  assert.equal(attribution(scale),'distribution');
  const rank=gain(y.slice().reverse());
  near(rank.total.mean,rank.order.mean);
  near(rank.distribution.mean,0);
  assert.equal(attribution(rank),'order');
  assert.equal(attribution(gain(y)),'unresolved');
  assert.equal(attribution({...scale,supported:false}),'unresolved');
});

test('changing order of interventions averages both paths, reversing arms negates the effect',()=>{
  const C=[1200,1000,1300],R=[920,1100,1220],f=[0,0,0];
  const a=contribution(exchange(C,R,f),950,0);
  assert.equal(a.orderFirst,200);
  assert.equal(a.orderSecond,120);
  assert.equal(a.order,160);assert.equal(a.distribution,60);
  assert.equal(a.total,220);
  const b=contribution(exchange(R,C,f),950,0);
  for(const key of ['total','order','distribution','dominance'])near(a[key],-b[key]);
});

test('paired totals agree with E322 and small bands remain unresolved',()=>{
  const y=Array.from({length:156},(_,i)=>[620,810,1200,1470,1802,2023][i%6]+i%37);
  const C=y.map((_,i)=>800+(i*137)%1091),R=C.map((v,i)=>.86*v+(i*79)%155);
  const rows=y.map((y,i)=>({y,base:C[i],next:R[i],weight:1}));
  const scores=paired(exchange(C,R,y.map((_,i)=>i%5)),y,250);
  const expected=audit(rows,250);
  match(scores,expected);
  assert.equal(scores.below.supported,false);
  assert.equal(scores.under2000.supported,true);
  expected.midLow.gain.lower+=.5;
  assert.throws(()=>match(scores,expected));
});

test('rank audit excludes target ties and cross-fold pairs and halves forecast ties',()=>{
  const y=[630,840,1200,1200,1550];
  const t=concordance({C:[2,2,1,1,99],R:[1,2,4,4,98]},y,[0,0,0,0,1]);
  assert.equal(t.general.all.pairs,5);
  assert.equal(t.general.all.C,.1);assert.equal(t.general.all.R,1);
  assert.equal(t.general.all.better,5);assert.equal(t.general.all.worse,0);
  assert.equal(t.general.wide.pairs,5);
  assert.equal(t.belowVsMidLow.all.pairs,2);assert.equal(t.lowerVsMidLow.all.pairs,2);
  assert.equal(t.midLow.all.C,null);
});

test('already-low raw and grid ties, severe harm, and sub-800 false displays count',()=>{
  const t=safety([1124,1300,1450],[1000,740,1449],[1101,1300,1450]);
  assert.equal(t.further.raw,2);
  assert.equal(t.further.shown,2);
  assert.equal(t.bands.midLow.raw.hurt100,1);
  assert.equal(t.bands.midLow.shown.hurt100,2);
  assert.equal(t.middle.midLow.nextSub800,1);
  assert.equal(t.veto,true);
});

test('held models use original folds and transfer averaging, with exact digest and E383 audit checks',()=>{
  const names=['shipped',...Array.from({length:117},(_,j)=>'z'+j),'ref'];
  const bundle=i=>({source:'rich',names,trees:Array.from({length:240},()=>({value:0})),initial:i,impute:{}});
  const models=Array.from({length:5},(_,i)=>({independent:bundle(i),repeated:bundle(10+i),sham:bundle(i-4)}));
  const rich=Object.fromEntries(names.slice(0,-1).map(k=>[k,1010]));
  const rows=Array.from({length:126},(_,i)=>{
    const y=[600,900,1200,1650,1900,2300][i%6]+i%11;
    return {role:'fit',sample:'general',weight:1,y,gameY:[y,y+1,y+2],
      direct:[900+i,800+i,920+i],x:{single:[rich,rich,rich]}};
  });
  const result=reconstruct([...rows,...rows.slice(0,2).map((r,i)=>({...r,sample:i?'lower':'below'}))],models);
  const {general,extras}=result;
  for(let i=0;i<general.length;i++)assert.equal(general[i].values[0].repeated,910+i+fold(i));
  assert.equal(extras[0].values[1].repeated,812);
  const proof={held:digest(general),supplemental:digest(extras)};
  verifyValues(result,proof);
  assert.throws(()=>verifyValues(result,{...proof,supplemental:proof.held}));
  assert.throws(()=>verifyValues({...result,general:general.slice().reverse()},proof));
  const prior=evaluate(result,80);
  const report=diagnose(general,prior,80);
  assert.equal(report.B.gains.general.n,126);
  assert.equal(report.sham.spread.R.n,126);
  assert.throws(()=>diagnose([...general,...extras],prior,80));
  assert.throws(()=>reconstruct([{...rows[0],role:'cal'}],models));
});
