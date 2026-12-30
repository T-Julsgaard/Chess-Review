import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate,history} from './history.mjs';
const game=(d,p=1200)=>({plain:p,strength:p+25,extraPlain:p-d,extra:p+25-d});
test('repeated evidence only, never use account or result',()=>{
  const a=[game(49),game(50),game(200)];
  assert.equal(estimate(a).history,1175);
  assert.equal(estimate(a).hidden,1150);
  assert(!estimate([game(49),game(49),game(200)]).triggered);
  assert(!estimate([game(50,1201),game(50),game(200)]).triggered);
  assert(!estimate([game(-30,370),game(0,400),game(50)]).triggered);
  assert.deepEqual(estimate(a),estimate(a.map(x=>({...x,rating:400,result:0}))));
  assert.throws(()=>estimate(a.slice(1)));
});
test('intermediate harm rules reject a large beginner gain',()=>{
  const groups=['below','midLow'].flatMap(start=>Array(50).fill(Array(3).fill({
    start,rating:start==='below'?700:1200,sf19:game(100)})));
  const x=history(groups,'sf19',['below','midLow'],values=>({gain:values[0],lower:values[0]}));
  assert.equal(x.byBand.below.ci.gain,100);
  assert.deepEqual(x.failures,['midLow error']);assert.equal(x.status,'fail');
});
