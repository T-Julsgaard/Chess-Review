import test from 'node:test';
import assert from 'node:assert/strict';
import {focal,band} from './panel.mjs';
import {interval,evaluate,estimator} from './metrics.mjs';

test('sampling uses the preselected side on either side of the boundaries',()=>{
  for(const id of ['synthetic-a','synthetic-b','synthetic-c']){
    const g={id,players:[{rating:640},{rating:710}]};
    for(const [rating,k] of [[799,'below'],[800,'lower'],[999,'lower'],[1000,null]]){
      g.players[focal(id)].rating=rating;
      assert.equal(band(g),k);
    }
  }
});
test('bootstrap keeps strata and weights one focal player per game',()=>{
  assert.deepEqual(interval([[1,1],[4]]),{lower:2,upper:2});
  const a=Array.from({length:400},(_,game)=>({game,band:game<200?'below':'lower',
    base:{crps:2,rank:game%5===0?.9:.45,effective:180},
    next:{crps:1.9,rank:game%5===0?.9:.5,effective:100}}));
  const run=()=>evaluate(a,{below:200,lower:200});
  assert(run().pass);
  a[202].next.rank=.91;
  assert(!run().checks.lowerTails);
  a[202].next.effective=28;
  assert(!run().checks.support);
  a[202].game=1;
  assert.throws(run);
});
test('only training and reference games inform peers and all 1000+ results match',()=>{
  const rows=Array.from({length:300},(_,i)=>({y:700+i,role:i<210?'train':'reference',fold:i%5,
    sf19:{quality:-.01*(i%20),stats:{length:2+i%2,legal:2.6}}}));
  const rate=estimator([...rows,{role:'validation',y:700}],'sf19');
  for(const y of [500,899,900,930,999,1000,1180]){
    const {base,next}=rate(y,{length:2,legal:3},-.08);
    if(y>=1000)assert.deepEqual(next,base);
    else assert.notEqual(next.effective,base.effective);
  }
});
