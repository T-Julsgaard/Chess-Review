import test from 'node:test';
import assert from 'node:assert/strict';
import {exceptional,flag,rank,tails,gate,report,visibility} from './metrics.mjs';
import {methods} from '../E313-narrow-peers/model.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

function row(v,percentile,adverse=0,n=20){
  const r={rating:917,account:900,movesRaw:v,moves:display(v),percentile,
    tactics:{n,adverse,rate:adverse/n},month:'synthetic',player:0,q:{},prefixChecks:{tested:1,fiveSoft:0}};
  for(const k of methods)r[k]={raw:v,shown:display(v)};
  return r;
}
test('exceptional cutoff uses independent tactics and both minimum counts',()=>{
  const a=row(1200,.9),b=row(600,.1,2);
  assert(exceptional([a,b]));
  for(const p of [[row(1200,.99,0,19),b],[a,row(600,.05,1,10)],[a,row(600,.05,2,21)],[b,a]])assert(!exceptional(p));
  assert.equal(flag(a,'five'),1);assert.equal(flag(a,'fiveRaw'),0);
  assert.equal(flag(a,'percentile'),1);assert.equal(flag(b,'percentile'),-1);
  assert.equal(tails([[a,b]]).fiveSoft.both,1);
  assert.equal(tails([[b,a]]).percentile.opposite,1);
  a.fiveSoft.shown=b.fiveSoft.shown=900;
  const x=visibility([a,b],[[a,b]]);
  assert.equal(x.upper.five.visible,1);assert.equal(x.upper.fiveSoft.visible,0);
  assert.equal(x.lower.fiveSoft.tied,1);assert.equal(x.upper.fiveSoft.tied,1);
});
test('account, raw order, ties and reversals stay separate',()=>{
  const a=row(920,.6),b=row(900,.4,2);
  a.ending.shown=850;
  const r=rank([[a,b]],true);
  assert.equal(r.fiveSoft.rate,.5);assert.equal(r.fiveSoftRaw.rate,1);
  assert.equal(r.fiveSoft.ending.better,1);assert.equal(r.fiveSoft.ending.repaired,0);
  assert.equal(r.fiveSoft.percentile.lower,-.5);
  assert.equal(rank([]).ending.rate,null);
  const x=report([[a,b,row(890,.42,1)]]);
  assert.equal(x.ranks.all.n,1);assert.equal(x.strong.pairs,1);
  assert.equal(x.frequency.fiveSoft.account,1);assert.equal(x.composition.outside,1);
  assert.equal(x.decision.vsHard,'insufficient');assert(!x.interpretable);
});
test('paired lower bounds and safety gates are inclusive only where specified',()=>{
  const all={n:250,fiveSoft:{ending:{lower:-.02,upper:0},shipped:{lower:.001,upper:.01}}};
  const h={cuts:4,cut100:1,up300:2,down300:1,changed:0,same:1};
  const screen={games:100,ending:h,shipped:h,fiveSoft:{...h,cuts:3,same:3}};
  assert.deepEqual(gate(all,screen,{fiveSoft:0}),{vsHard:'unresolved',vsCurrent:'pass',
    stable:true,account:true,fewer:true,severe:true});
  assert.equal(gate(all,screen,{fiveSoft:1}).stable,false);
  all.fiveSoft.ending.upper=-.03;all.fiveSoft.ending.lower=-.04;
  assert.equal(gate(all,screen,{}).vsHard,'fail');
});
