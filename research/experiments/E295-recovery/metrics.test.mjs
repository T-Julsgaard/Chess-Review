import test from 'node:test';
import assert from 'node:assert/strict';
import {report,primary,population} from './metrics.mjs';
function row(rate,moves,finalMoves,general=true){
  return {start:'lower',outcome:0,rating:900,person:0,general,misses:[],worst:'none',
    tactics:{rate,realized:0,missed:0,offered:0},
    sf18:{moves,adjustedMoves:moves,finalMoves,peer:moves,adjustedPeer:moves,finalPeer:finalMoves,
      quality:-.04,adjusted:-.06,final:-.04,recovered:true,sustained:false,
      strength:1000,plain:1050,extraPlain:1000,extra:950,shipped:1100,effective:180}};
}
const keys=['moves','adjustedMoves','finalMoves'];
test('correct inversion and verify independent general-sample check',()=>{
  const a=[row(0,.1,.8),row(.1,.8,.2),row(.05,.5,.5)];
  const r=report([a],'sf18',['below','lower','upper','midLow','midHigh']);
  assert.equal(r.moves.ci.gain,2);
  assert.equal(r.moves.checks.general.n,1);
  assert.equal(r.moves.checks.lower.n,1);
  assert.equal(r.moves.status,'unresolved');
  assert.equal(r.restored.changed,0);
  assert.equal(r.restored.moves[2].changes,2);
  assert.equal(r.mateGroups.none.games,3);
  assert.equal(r.history.status,'unresolved');
  assert.equal(r.early.games,0);
});
test('general safety check matters even if pooled extremes pass',()=>{
  const gain=[row(0,.4,.7,false),row(.1,.4,.3,false),row(.01,.5,.5,false)];
  const same=[row(0,.5,.5),row(.1,.4,.4),row(.01,.5,.5)];
  const harm=[row(0,.5,.1),row(.1,.5,.1),row(.01,.5,.5)];
  const groups=[...Array(90).fill(gain),...Array(28).fill(same),harm,harm];
  const r=primary(groups,'sf18',keys,['lower']);
  assert.equal(r.all.unsafe,false);assert.equal(r.checks.general.unsafe,true);
  assert.equal(r.status,'fail');assert.deepEqual(r.failures,['extremes general']);
});
test('count changed classes and reject invalid percentiles',()=>{
  const x=row(0,.1,.9);
  assert.equal(population([x],'sf18').peer[2].up20,1);
  x.sf18.finalPeer=NaN;assert.throws(()=>population([x],'sf18'));
});
