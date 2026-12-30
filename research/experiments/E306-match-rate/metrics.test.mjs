import test from 'node:test';
import assert from 'node:assert/strict';
import {direction,compare,interval,screen,report} from './metrics.mjs';
function row(rate,adverse,moves=1200,visible=true){
  return {rating:1209,result:1,tactics:{rate:adverse},sf19:{rate,moves,visible,context:moves,cut:9},
    sf18:{rate:1-rate,moves}};
}
test('pairs use the largest eligible contrast, ties count half, missing comparisons stay missing',()=>{
  const a=row(.4,.1,1100,false),b=row(.5,.2),c=row(.45,.15);
  const x=report([[b,c,a]]);
  assert.equal(x.all.pairs,1);
  assert.equal(x.visible.pairs,0);
  assert.equal(x.visible.sf19.context.score,null);
  assert.equal(x.all.sf19.rate.wideReversals,1);
  assert.equal(x.all.rateOpposite,1);
  assert.equal(x.all.sf18.rate.score,1);
  assert.deepEqual(screen([a,b,c]),{games:3,withheld:1,early:1,below:1,equal:0,above:0,won:1,drawn:0});
  assert.equal(compare([[a,a]]).sf19.moves.score,.5);
  assert.equal(report([[a,a,a]]).all.pairs,0);
});
test('paired bootstrap handles identical differences and signed ties',()=>{
  assert.equal(direction(0),.5);
  assert.equal(direction(-.01),0);
  assert.throws(()=>direction(NaN));
  assert.deepEqual(interval([-.5,-.5]),{gain:-.5,lower:-.5,upper:-.5});
  const p=compare([[row(.8,.1),row(.2,.3)]],true);
  assert.equal(p.sf19.moves.rateMinusRating.gain,.5);
  assert.equal(p.sf18.moves.rateMinusRating.gain,-.5);
});
