import test from 'node:test';
import assert from 'node:assert/strict';
import {outside,assign,guard,diagnostic,evaluate} from './crossfit.mjs';

const groups=Array.from({length:5},(_,fold)=>({fold,sample:'general',start:3*fold}));
const rows=Array.from({length:15},(_,j)=>Math.floor(j/3));
test('entire histories are held out and remaining triples stay aligned',()=>{
  for(let k=0;k<5;k++)assert.deepEqual(outside(groups,rows,k),rows.filter(x=>x!==k));
});
test('additional histories never enter the reference',()=>{
  const more=[...groups,{fold:1,sample:'below',start:null},{fold:3,sample:'lower',start:null}];
  assert.deepEqual(outside(more,rows,0),outside(groups,rows,0));
  assert.throws(()=>outside([...more,{fold:1,sample:'lower',start:15}],rows,0));
});
test('reject invalid folds, misalignment, missing rows and non-unit weights',()=>{
  assert.throws(()=>outside(groups,rows,5));
  assert.throws(()=>outside(groups.slice(1),rows,2));
  assert.throws(()=>outside(groups,rows.slice(1),2));
  assert.throws(()=>evaluate([{weight:2,games:[]}],[1,2,3],[1,2,3]));
});
const decide=(y,raw=-1,b=.15)=>assign({legacy:{raw}},{y,base:[.05,.05],beginner:[b,.1]}).transition.raw;
test('exact transition, threshold tie and missing evidence',()=>{
  assert.equal(decide(800),0);assert.equal(decide(1049),0);assert.equal(decide(1050),-1);
  assert.equal(decide(1100,-1,.95),-1);assert.throws(()=>decide(800,-1,null));
  for(const x of [1,0,null])assert.equal(decide(800,x),x);
});
test('one harder game behind a cleaner game cannot be recovered for free',()=>{
  const values=[true,false,false].map((clean,id)=>({clean,id,restore:!clean,
    x:{n:12,product:.06,peak:id===2?.8:.4,rate:.15},base:[.02,.04]}));
  const x=diagnostic(values);
  assert.equal(x.bounds.safe,1);assert.equal(x.pairs,1);assert.equal(x.tie,1);
  assert.deepEqual(x.restored,{clean:0,other:2});assert.equal(x.needed,1);
});
test('retention cannot override harm in either intermediate band',()=>{
  const group=()=>({metrics:{'vs.legacy.all.net':{rate:0},'vs.legacy.lowTwice':{rate:0}},
    cases:{all:{clean:{counts:{legacy:3,peer:2,matched:2,transition:2}},other:{counts:{matched:5,transition:5}}}}});
  const table={below:group(),lower:group(),midLow:group(),midHigh:group(),
    under2000:{metrics:{'kept.all.otherLow':{rate:.9,players:40}}}};
  assert(guard(table).pass);
  table.midHigh.metrics['vs.legacy.all.net'].rate=-.001;
  assert(!guard(table).pass);
  table.midHigh=group();table.midLow.metrics['vs.legacy.lowTwice'].rate=.0001;
  assert(!guard(table).pass);
  table.midLow=group();table.lower.cases.all.clean.counts.matched=1.99;
  assert(!guard(table).pass);
});
