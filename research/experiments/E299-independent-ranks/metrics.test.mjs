import test from 'node:test';
import assert from 'node:assert/strict';
import {report,agreement,blend,stability,decision} from './metrics.mjs';
const bands=['below','lower','midLow','midHigh'];
function game(i,j){
  const improved=[.8,.6,.5][j],base=[.5,.4,.5][j],b=blend(base,improved);
  const v={moves:base,peer:base,newPeer:improved,newMoves:improved,blendPeer:b,blendMoves:b,
    shipped:1100,plain:1200,strength:1300,effective:100,counts:{exact:0,decisions:10,flat:1},contextRating:1300,baseline:.6};
  return {person:i,general:true,start:bands[i%4],rating:1300,outcome:1,sf19:v,sf18:{...v},
    tactics:{rate:[0,.05,.01][j],realized:0,offered:0,missed:0}};
}
test('full result needs both builds and agreement, sparse bands stay unresolved',()=>{
  const groups=Array.from({length:120},(_,i)=>[0,1,2].map(j=>game(i,j)));
  const sf19=report(groups,'sf19',bands),sf18=report(groups,'sf18',bands);
  assert.equal(sf19.moves.full.status,'pass');assert.equal(sf19.peer.full.all.gain,1);
  assert.equal(sf19.moves.blend.status,'fail');
  assert.equal(sf19.strength.general.shipped.mae,200);
  assert.equal(sf19.strength.general.strength.mae,0);
  assert.equal(report(groups.slice(1),'sf19',bands).peer.full.status,'unresolved');
  const results={sf19,sf18,agreement:agreement(groups.flat()),generalAgreement:agreement(groups.flat())};
  assert.equal(decision(results).peer.full.status,'pass');
  results.generalAgreement.newPeer.wide=5;
  assert.equal(decision(results).peer.full.status,'fail');
  sf18.moves.full.status='fail';
  assert.equal(decision(results).moves.full.status,'fail');
});
test('stability thresholds are inclusive, and blend preserves endpoints',()=>{
  const x={games:100,a:{wide:3,gap:.05,sameFlag:.9},b:{wide:4,gap:.055,sameFlag:.89}};
  assert.deepEqual(stability(x,'a','b').failures,[]);
  x.b={wide:5,gap:.056,sameFlag:.889};
  assert.equal(stability(x,'a','b').failures.length,3);
  assert.equal(blend(1,1),1);assert.equal(blend(0,0),0);assert.equal(blend(1,0),.6);
  assert.throws(()=>blend(.1,NaN));
});
