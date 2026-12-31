import test from 'node:test';
import assert from 'node:assert/strict';
import {sequence} from '../E315-moves-recognition/model.mjs';
import {features} from '../E321-sf19-histories/model.mjs';
import {persistence} from './persistence.mjs';

// Synthetic nonforced decisions. Errors come first to make each run of k
// errors produce k-1 repeated decisions. Tactical counts are subsets here.
function synthetic(n,contested,errors,adverse=errors,loose=adverse){
  const moves=Array.from({length:n},(_,i)=>({
    bestExpected:i<contested ? .5 : .05,loss:i<errors ? .25 : 0,cpLoss:i<errors?180:0
  }));
  const rich={base:1450,shipped:1380,...sequence(moves)};
  const tactics={tactic_offer:0,tactic_taken:0,tactic_missed:0,tactic_recap:0,
    tactic_retaken:0,tactic_skipped:0,tactic_loose:loose/(n+5),tactic_major:0,
    tactic_other:0,tactic_repeat:Math.max(0,loose-1)/(n+5),tactic_mateMiss:0,
    tactic_mateAllow:(adverse-loose)/(n+5),tactic_adverse:adverse/(n+5),
    tactic_loss:.25*adverse/(n+5),tactic_checkLoss:0,tactic_pressureLoss:0,
    tactic_quietLoss:.25*errors/(n+3)};
  return {rich,tactics,q:{n,accuracy:75,wdl:83},n,contested,errors,adverse,loose};
}
const args=games=>[features(games),games.map(g=>g.q)];
const vector=games=>persistence(...args(games));
const triple=counts=>counts.map(k=>synthetic(30,20,k));

test('equal pooled losses from one bad game and from recurring mistakes differ',()=>{
  const once=vector(triple([6,0,0])),often=vector(triple([2,2,2]));
  assert.equal(once.persist_errorsRate,often.persist_errorsRate);
  assert.equal(once.persist_errorsRate,7/68);
  assert.equal(once.persist_errorsPairMin,1/48);
  assert.equal(often.persist_errorsPairMin,5/48);
  assert.equal(often.persist_errorGames,3);
  assert.equal(once.persist_repeatGames,1);
  assert.equal(often.persist_repeatsRate,3/65);
  for(const k of ['errors','adverse','loose']){
    assert.equal(once['persist_'+k+'Multi'],1);
    assert.equal(often['persist_'+k+'Multi'],3);
  }
  assert.equal(once.persist_loosePairMin,0);
  assert.equal(often.persist_loosePairMin,4/65);
});

test('no contested decisions keep the original smoothing and explicit support',()=>{
  const z=vector([10,14,200].map(n=>synthetic(n,0,0)));
  assert.equal(z.persist_choices,224);
  assert.equal(z.persist_contested,0);
  assert.equal(z.persist_supported,0);
  assert.equal(z.persist_errorsRate,1/8);
  assert.equal(z.persist_errorsPairMin,1/8);
  assert.equal(z.persist_repeatsRate,0);
  assert.equal(z.persist_adversePairMin,0);
});

test('clustering distinguishes nearby errors from the same count spaced apart',()=>{
  const games=[10,20,200].map(n=>synthetic(n,n,3,0,0));
  const clustered=vector(games);
  for(const g of games){
    const moves=Array.from({length:g.n},(_,i)=>({
      bestExpected:.5,loss:[0,4,8].includes(i) ? .25 : 0,cpLoss:[0,4,8].includes(i)?180:0
    }));
    Object.assign(g.rich,sequence(moves));
  }
  const spaced=vector(games);
  assert.equal(spaced.persist_errorsRate,clustered.persist_errorsRate);
  assert.equal(spaced.persist_repeatsRate,0);
  assert.equal(clustered.persist_repeatsRate,6/235);
  assert.equal(clustered.persist_repeatsMulti,3);
  assert.equal(spaced.persist_repeatGames,0);
});

test('unequal opportunities round trip and pool independently of game order',()=>{
  const cases=Array.from({length:191},(_,i)=>{
    const n=10+i,s=(i*17)%(n+1),e=(i*13)%(s+1),a=(i*11)%(e+1);
    return synthetic(n,s,e,a,(i*7)%(a+1));
  });
  const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  for(const [i,g] of cases.entries()){
    const games=[g,cases[(i+37)%cases.length],cases[(i+81)%cases.length]];
    const x=features(games),p=vector(games);
    const sum=k=>games.reduce((t,v)=>t+v[k],0);
    assert.equal(Object.keys(p).length,17);
    assert(Object.keys(p).every(k=>!Object.hasOwn(x.rich,k)&&Number.isFinite(p[k])));
    assert.equal(p.persist_errorsRate,(1+sum('errors'))/(8+sum('contested')));
    assert.equal(p.persist_adverseRate,sum('adverse')/(sum('n')+5));
    assert.equal(p.persist_looseRate,sum('loose')/(sum('n')+5));
    assert.equal(p.persist_errorsPairMin,Math.min(...games.map((_,j)=>{
      const [a,b]=games.filter((_,k)=>j!==k);
      return (a.errors+b.errors+1)/(a.contested+b.contested+8);
    })));
    for(const order of permutations)assert.deepEqual(vector(order.map(j=>games[j])),p);
  }
});

test('only the specified evidence influences the added fields',()=>{
  const [x,q]=args(triple([1,3,2])),p=persistence(x,q);
  for(const row of [x,x.rich,...x.single,...x.singleRich,...q]){
    Object.assign(row,{role:'test',sample:'below',rating:710,result:0,weight:0,
      accuracy:10,wdl:17,player:'id',opponent:950,direct:33,shipped:1400});
  }
  assert.deepEqual(persistence(x,q),p);
});

test('reject invalid supports, misaligned rows, fractional or impossible counts',()=>{
  for(const mutate of [
    (x,q)=>q.pop(),x=>x.single.pop(),x=>x.singleRich.pop(),
    (x,q)=>q[0].n=9,(x,q)=>q[0].n=201,(x,q)=>q[0].n=10.4,
    (x,q)=>q[0].n=29,x=>x.single[0].eligibleCount=NaN,
    x=>x.single[0].eligibleCount=x.singleRich[0].eligibleCount=Math.log1p(31),
    x=>x.single[0].errorRate=x.singleRich[0].errorRate=1,
    x=>x.single[0].repeatErrors=x.singleRich[0].repeatErrors=2/25,
    x=>x.singleRich[0].errorRate=0,x=>x.singleRich[0].tactic_adverse=1.5/35,
    x=>x.singleRich[0].tactic_loose=3/35,x=>x.singleRich[0].tactic_loose=Infinity
  ]){
    const [x,q]=args(triple([2,1,0]));
    mutate(x,q);
    assert.throws(()=>persistence(x,q));
  }
});
