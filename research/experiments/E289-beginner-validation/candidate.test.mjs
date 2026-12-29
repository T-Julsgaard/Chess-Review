import {test} from 'node:test';
import assert from 'node:assert/strict';
import {risk,adjust,localRank,fit} from './candidate.mjs';

test('bounded correction tapers and preserves timing increments until the floor',()=>{
  assert.deepEqual(adjust(1100,1200,1),{plain:800,timed:900});
  assert.deepEqual(adjust(1400,1320,1),{plain:1250,timed:1170});
  assert.deepEqual(adjust(1600,1550,1),{plain:1600,timed:1550});
  assert.deepEqual(adjust(450,410,1),{plain:400,timed:400});
  assert.throws(()=>adjust(1000,1110,.2));
});
test('training rejects evaluation roles and prediction ignores inaccessible inputs',()=>{
  const rows=Array.from({length:200},(_,i)=>({split:'train',stratum:'ordinary',ratingTarget:500+5*i,
    keys:{single:['opening']},rich:{x:i%3}}));
  assert.throws(()=>fit([{...rows[0],split:'test'}]));
  const x=fit(rows);
  assert.equal(x.index.single.opening[1],rows.reduce((s,r)=>s+r.ratingTarget,0));
  assert.equal(risk(x,rows[0]),risk(x,{...rows[0],ratingTarget:2300,clock:{x:1},result:'0-1'}));
});
test('local reference includes distance ties and midranks quality ties',()=>{
  const ref=Array.from({length:181},(_,i)=>({rating:i<179?700:i===179?670:730,quality:1}));
  ref.push({rating:750,quality:10});
  assert.deepEqual(localRank(ref,700,1),{n:181,radius:30,rank:.5});
  assert.equal(localRank(ref.reverse(),700,0).rank,0);
  assert.throws(()=>localRank([],700,0));
});
