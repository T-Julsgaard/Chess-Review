import test from 'node:test';
import assert from 'node:assert/strict';
import {disagreements} from './disagreements.mjs';
test('partition gives endings priority, counts flips and half-credit changes',()=>{
  const game=(rate,hard,small,flags={})=>({tactics:{rate},q:{},ending:{shown:hard},
    shipped:{shown:hard},five:{shown:hard},fiveSoft:{shown:small},...flags});
  const a=game(0,800,900,{long:true,recovery:true,q:{trim:true}});
  const b=game(.2,900,800),c=game(.1,800,800);
  const s=disagreements([[a,b,c],[{...a,q:{},fiveSoft:{shown:800}},b,c]]);
  assert.equal(s.all.hard.gain,1.5);assert.equal(s.all.hard.up,2);
  assert.equal(s.anyRecovery.hard.n,2);assert.equal(s.recovered.hard.n,0);
  assert.equal(s.otherEnding.hard.cells[0][1],1);assert.equal(s.strict.hard.cells[0][2],1);
});
