import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,paired} from './audit.mjs';
function example(i,rating=2300,stratum='ordinary'){
  return {id:i,rating,stratum,n:20,equal:8,change:0,median:1600,candidate:rating,previous:rating-100,
    independent:rating+200,shipped:rating-50};
}
test('clustered paired gains weight sides and keep games intact',()=>{
  const a=example(1),b=example(2);
  b.previous=b.rating+400;
  const interval=paired([a,a,b],'previous');
  assert.deepEqual(interval,{games:2,gain:200,equalGames:250,lower:100,upper:400});
  assert.deepEqual(paired([a,a],'previous').lower,100);
});
test('short and elite groups need independent games and ordinary safety is mandatory',()=>{
  const a=Array.from({length:160},(_,i)=>example(i,i<49?2600:2300,'high'));
  const b=Array.from({length:50},(_,i)=>example(200+i,1300));
  const result=evaluate([...a,...b]);
  assert.deepEqual(result.violations,[]);
  assert(result.unresolved.includes('elite claim')&&result.unresolved.includes('short'));
  assert.equal(result.high.games,160);assert.equal(result.ordinary.games,50);
  for(const x of b)x.candidate+=40;
  assert.deepEqual(evaluate([...a,...b]).violations,['ordinary bias']);
  for(const x of a)x.candidate-=200;
  assert(evaluate([...a,...b]).violations.includes('high vs previous'));
});
