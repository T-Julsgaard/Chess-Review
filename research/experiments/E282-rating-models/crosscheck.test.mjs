import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitPeers,published,fitAdjustment,score,shift} from './peers.mjs';
import {contextualRating} from '../../../lib/public-scoring.js';
import {compare} from './metrics.mjs';

// Independent synthetic checks using the quadratic CRPS definition,
// direct likelihood grid, and the shipped tie correction.
const close=(a,b)=>assert(Math.abs(a-b)<1e-9);
test('empirical quality loss equals the direct expectation over all pairs',()=>{
  const train=Array.from({length:47},(_,i)=>({quality:55+(i*19)%45,rating:750+i*41,
    split:'train',context:{x:i%3}}));
  const test={quality:97,rating:2050,context:{x:1}};
  const actual=fitPeers(train)(test,{bandwidth:400,mix:0});
  const weights=train.map(p=>Math.exp(-((p.rating-test.rating)**2)/320000));
  const total=weights.reduce((a,b)=>a+b);
  let brute=0;
  train.forEach((p,i)=>{
    brute+=weights[i]*Math.abs(p.quality-test.quality)/total;
    train.forEach((q,j)=>{brute-=weights[i]*weights[j]*Math.abs(p.quality-q.quality)/(2*total**2)});
  });
  close(actual.crps,brute);
  const model={peers:train.map(p=>({...p,weight:1})),bandwidth:400};
  const old=published(model)(test);
  close(actual.crps,old.crps);
  const production=contextualRating(test.rating,test.quality,11,model);
  assert(production.adjusted);
  close((old.rank*old.effective+.5)/(old.effective+1),production.percentile);
  close(shift(old,11),(2*production.percentile-1)*11/31*old.effective/(old.effective+20));
});
test('penalized future adjustment maximizes direct likelihood within a dense grid',()=>{
  const pairs=Array.from({length:80},(_,i)=>({split:'train',outOfFold:true,rating:1510,opponent:1550,
    outcome:[1,.5,0,1,1][i%5],shift:i%5===2?-.4:.2}));
  const loss=b=>pairs.reduce((s,r)=>{
    const p=1/(1+10**((r.opponent-r.rating-b*r.shift)/400));
    return s-r.outcome*Math.log(p)-(1-r.outcome)*Math.log(1-p);
  },b**2/20000);
  const b=fitAdjustment(pairs);
  assert(b>0&&b<400);
  for(let i=0;i<=4000;i++)assert(loss(b)<=loss(i/10)+1e-10);
  close(loss(b),pairs.reduce((s,r)=>s+score(r.rating+b*r.shift,r.opponent,r.outcome).logLoss,b*b/20000));
});
test('gates reject negative development, excessive subgroup harm and insufficient practical gain',()=>{
  const rows=Array.from({length:200},(_,id)=>({id,rating:1300,color:'w',month:'2026-07',
    n:28,increment:0,candidate:.60,published:.64,recorded:.605}));
  const dev=compare(rows,'later',['recorded','published']);
  const result=compare(rows,'later',['recorded','published'],dev);
  assert(result.tests.published.pass);
  assert(!result.tests.recorded.pass);
  assert(!result.pass);
  dev.summary.published=.59;
  assert(!compare(rows,'later',['published'],dev).pass);
  const context=rows.map(r=>({...r,candidate:r.id<50?1.06:.7,published:1,rating:r.id<50?800:1650}));
  const c=compare(context,'context',['published']);
  assert.deepEqual(c.blocked,[['rating/below1000','published']]);
});
