import test from 'node:test';
import assert from 'node:assert/strict';
import {fit as reference,training} from '../E454-paired-loss/fit.mjs';
import {eligible} from '../E464-player-pairs/pairs.mjs';
import {fit,prepare} from './weighted.mjs';
const game=rate=>({tactics:{rate,n:20,adverse:rate*20},segments:[rate,rate*.2,rate*.3,0,rate*.1,0]});
function player(pool,sample,rates){
  const games=rates.map(game);
  return {games,sample,pool,pair:eligible(games).chosen};
}
const rows=[player(1,'general',[0,.05,.1]),player(2,'general',[0,.02,.06]),
  player(3,'general',[0,0,.2]),player(4,'general',[0,.02,.01]),
  player(5,'cal',[0,.5,1]),player(5,'supplement',[0,1,.5])];

test('the eligible population is unchanged with no extra players or missing histories',()=>{
  const a=prepare(rows,5,false);
  assert.equal(a.players,3);
  assert.deepEqual(a.weights,[1/3,1/3,1/3,1,.5,.5]);
  assert.deepEqual(prepare(rows,1,false).weights,[1,.5,.5]);
  assert.deepEqual(prepare(rows,2,false).weights,[1/3,1/3,1/3,.5,.5]);
});
test('unit weights recover the selected-only fit across exclusions',()=>{
  for(const f of [1,2,3,4,5]){
    const a=prepare(rows,f,true);
    assert.deepEqual(a.pairs,training(rows,f));
    assert.deepEqual(fit(a),reference(a.pairs));
  }
});
test('splitting a single observation preserves the objective and coefficients',()=>{
  const [x,y]=prepare(rows,1,true).pairs;
  const a=fit({pairs:[x,y],weights:[1,1]});
  const b=fit({pairs:[x,x,x,y],weights:[1/3,1/3,1/3,1]});
  assert(Math.abs(a.final-b.final)<1e-10);
  assert(a.b.every((v,i)=>Math.abs(v-b.b[i])<1e-8));
});
test('reject missing weights or invalid observations',()=>{
  assert.throws(()=>fit({pairs:[[1,2,3]],weights:[1]}));
  assert.throws(()=>fit({pairs:[[1,0,0,0,0,0]],weights:[0]}));
  assert.throws(()=>fit({pairs:[[1,0,0,0,0,0]],weights:[]}));
});
