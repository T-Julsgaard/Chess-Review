import test from 'node:test';
import assert from 'node:assert/strict';
import {agree,decision,validate,limits,study,evaluateTies} from './consensus.mjs';

const game=(n,a,b=a,c=b,d=c)=>({rms:{shown:n},before:{shown:a},after:{shown:b},moves:{shown:c},direct:{shown:d}});
test('require four strictly agreeing scores',()=>{
  const a=game(900,2),b=game(900,1);
  assert.equal(agree([a,b]),1);assert.equal(agree([b,a]),-1);
  assert.equal(agree([a,game(900,1,1,1,2)]),0);
  assert.equal(agree([a,game(900,1,1,1,3)]),0);
  assert.throws(()=>agree([a,{}]));
});
test('existing strict ordering is retained even if all votes disagree',()=>{
  const pair=[game(900,4),game(950,1)];
  assert.equal(decision(pair,'rms'),-1);
  const x=study([pair],'rms',20);
  assert.equal(x.ties,0);assert.equal(x.audit.all.gain,0);
});
test('partial order handles disagreement without inventing equality',()=>{
  const games=[game(900,2,2),game(900,1,3),game(900,1,1)];
  assert.deepEqual(validate(games,'rms'),{flat:true,distinguished:true});
  assert.equal(decision([games[0],games[1]],'rms'),0);
  assert.equal(decision([games[0],games[2]],'rms'),1);
});
test('count wrong and unresolved ties in overall performance',()=>{
  const a=game(900,2),b=game(900,1);
  const x=study([[a,b],[a,b],[b,a],[b,b],[a,game(950,3)]],'rms',22);
  assert.equal(x.ties,4);assert.equal(x.ceiling,.4);
  assert.equal(x.audit.all.accuracy,2/3);assert.equal(x.audit.all.coverage,.75);
  assert.equal(x.audit.all.gain,.1);assert.equal(x.accuracy,null);
});
test('limits are repeatable and reject sparse and constant data',()=>{
  const x=Array.from({length:40},(_,i)=>i%2);
  assert.deepEqual(limits(x,18),limits(x,18));assert(limits(x,18));
  assert.equal(limits(x.slice(1),18),null);assert.equal(limits(x.fill(1),18),null);
  assert(!evaluateTies([]).screen.general.support);
});
