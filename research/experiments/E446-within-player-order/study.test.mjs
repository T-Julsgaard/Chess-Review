import test from 'node:test';
import assert from 'node:assert/strict';
import {scores,judge,movement,summary,history,screen} from './within.mjs';

const first={base:[.04,.08],beginner:[.11,.16],y:1050};
const second={base:[.05,.07],beginner:[.12,.15],y:1000};
const result=judge(scores(first,1000,-1),scores(second,1000,-1));
test('the first rating and pregame ratings can give opposite orders',()=>{
  assert.equal(result.order.base,1);assert.equal(result.order.fixed,1);
  assert.equal(result.order.updated,-1);assert(result.disagree);
  assert.equal(result.order.average,0);
});
test('classification and support cannot silently change',()=>{
  assert.throws(()=>scores(first,1000,0));
  assert.throws(()=>scores({...first,beginner:[null,.1]},1000,-1));
  assert.equal(scores({...first,base:[null,.1],beginner:[null,.1]},1000,null),null);
  assert.equal(judge(null,{}),null);
});
test('above the transition, the updated blend agrees with the base',()=>{
  for(const y of [1100,1400]){
    const a=scores({...first,y},1050,-1);
    assert.equal(a.updated,a.base);assert(a.fixed>a.base);
  }
});
test('pair orientation follows tactical evidence and both games must have scores',()=>{
  const games=[.4,.1,.2].map(rate=>({legacy:{tactics:{rate},raw:-1,result:1}}));
  const p=history(games,[second,first,first],1000);
  assert.equal(p.lows,2);assert(p.same);assert.deepEqual(p.result,result);
  games[0].legacy.raw=null;
  const missing={base:[null,.01],beginner:[null,.02]};
  const q=history(games,[missing,first,first],1000);
  assert.equal(q.lows,1);assert.equal(q.result,null);
});
test('half ties and reversals reconcile exactly',()=>{
  const rows=[[-1,0],[0,1],[1,0],[1,-1],[-1,1],[1,1]].map(([base,fixed])=>({order:{base,fixed}}));
  const v=movement(rows,'base','fixed');
  assert.equal(v.sum,.5);assert.equal(v.changed,5);assert.equal(v.tieGain,2);assert.equal(v.tieLoss,1);
});
test('paired bootstrap is reproducible and uncovered pairs stay in the coverage count',()=>{
  const rows=Array.from({length:60},(_,i)=>({result:i%2?result:{...result,order:{...result.order,updated:1}}}));
  rows.push({result:null});
  const m=summary(rows,446);
  assert.deepEqual(m,summary(rows,446));assert.equal(m.n,60);assert.equal(m.pairs,61);
  assert.equal(m.effect.updated.sum,-30);assert(m.effect.drift.ci[1]<0);
  assert.equal(summary([],446).rate.updated,null);
});
test('a favorable average cannot override an intermediate low-game loss',()=>{
  const part=()=>({n:100,effect:{updated:{changed:40,sum:10,ci:[.01,.2]}}});
  const group=()=>({all:part(),low:part()});
  const sample=()=>({below:group(),lower:group(),midLow:group(),midHigh:group()});
  const cal=sample(),general=sample();
  assert(screen({cal,general}).advance);
  general.midHigh.low.effect.updated.sum=-1;
  assert(!screen({cal,general}).advance);
});
