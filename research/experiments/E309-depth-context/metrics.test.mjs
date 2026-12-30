import test from 'node:test';
import assert from 'node:assert/strict';
import {decision,summary} from './metrics.mjs';
import {identify} from '../E302-zero-opportunity/metrics.mjs';
import {engineExpectedPoints,publicMoveQuality} from '../../../lib/public-scoring.js';

test('WDL zero can coexist with positive loss on the primary accuracy curve',()=>{
  const best={cp:-650,wdl:[0,0,1000]},actual={cp:-900,wdl:[0,0,1000]};
  assert.equal(engineExpectedPoints(best),0);
  assert.equal(engineExpectedPoints(actual),0);
  const x=publicMoveQuality(best,actual,{outcome:{slopePerPawn:.2},choice:{temperature:20}});
  assert(x.quality<100&&x.loss>0);
});
test('a late stretch must hit both length and fraction thresholds',()=>{
  const game=(n,k)=>[
    ...Array.from({length:n-k-1},()=>({bestExpected:.5,played:.5})),
    {bestExpected:.35,played:.1},
    ...Array.from({length:k},()=>({bestExpected:0,played:0}))];
  assert(identify(game(12,3)).warn);
  assert(!identify(game(13,3)).warn);
  assert(!identify(game(8,2)).warn);
  assert(identify(game(14,4)).warn);
});
test('paired sides, early and unsupported cases, fixed disagreement and strict gates',()=>{
  const x={supported:true,warn:true,early:false,flag:false,crossed:true,rise:150,moves:-100,loss:true,estimate:1300};
  const row=sf18=>({game:'synthetic',rating:1250,sf18,result:.5});
  const data=[x,{...x,early:true},{supported:false},{...x,flag:true,warn:false}].map(row);
  const out=summary(data,'sf18');
  assert.equal(out.games,1);assert.equal(out.sides,4);assert.equal(out.supported,3);
  assert.equal(out.onlyPrimary,2);assert.equal(out.onlyFixed,1);
  assert.equal(out.eligible,1);assert.equal(out.peer.up100,1);assert.equal(out.moves.down,1);
  assert.equal(out.draws,1);
  assert.deepEqual(decision(out).failures,['sample']);
  const boundary={eligible:100,peer:{up100:90,median:150},crossed:20};
  assert(decision(boundary).pass);
  assert(!decision({...boundary,crossed:19}).pass);
  assert(!decision(summary([],'sf18')).pass);
});
