import test from 'node:test';
import assert from 'node:assert/strict';
import {validate} from './verify.mjs';

// Each of the 50 cells has the same six offsets. A low rating is
// 700 points below the 1300 grid mark, the two middle ratings are
// exactly there and 250 higher. Keep all denominators nonzero.
const locations=Array.from({length:9},(_,i)=>1300+i);
const displacements=Array.from({length:10},()=>[0,10,20,30]);
const fixture=Array.from({length:50},(_,i)=>{
  const B=1300+Math.floor(i/5),H=B+10*(i%5);
  return [600,900,1300,1550,1900,2100].map(y=>({B,H,y,sample:'general'}));
}).flat();
const actions=(left,right)=>Array.from({length:50},()=>({left,right}));
const models=right=>({control:{locations,displacements,actions:actions(0,right)},
  candidate:{locations,displacements,actions:actions(14,1)}});
function certificate(weights,numerator){
  const lower={numerator,denominator:weights.reduce((a,b)=>a+b,0)};
  return {weights,bounds:{lower,middleFloor:{numerator,denominator:1}}};
}

test('primary includes cost for 1000–1399, even when beginners have no cost coefficient',()=>{
  // Covering 600 costs an extra 700 for y=1300. Missing costs 1000.
  // Subtract the 150 allowance. Both active weights are 1.
  const a=certificate([1,0,1,0,0,0,0,0],550);
  validate(fixture,models(1),a,false);
  assert.throws(()=>validate(fixture,models(5),a,false));
});

test('primary includes 1400–1799 costs, retention also counts the beginner baseline',()=>{
  // At y=1550 the control already ends at the target. Covering 600
  // would force a miss by at least 150, so paying 1000−150 wins.
  validate(fixture,models(5),certificate([0,1,1,0,0,0,0,0],850),false);
  // A positive extra coefficient on y=600 forces a long left tail
  // even without a coverage penalty. Other cells have no extra cost.
  const c=certificate([1,0,0,0,0,0,0,0,1,0],700);
  validate(fixture,models(1),c,true);
  assert.throws(()=>validate(fixture,models(1),c,false));
});
