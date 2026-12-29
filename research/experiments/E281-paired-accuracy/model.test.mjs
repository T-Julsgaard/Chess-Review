import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {choose} from './panel.mjs';
import {fit,fitScalar,metric,interval,nll,baseline,quality} from './model.mjs';

// Authored inputs only. No human labels or archive access.
test('selection depends on history and ID, not game points or player strength',()=>{
  const game={id:'fixture',moves:'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 e1g1 e8g8 c2c3'.split(' ')};
  const p=choose(game,Chess);
  assert.deepEqual(p,choose({...game,result:'0-1',players:[{rating:2000}]},Chess));
  assert([10,11].includes(p.ply));
  assert.equal(p.history.length,p.ply-1);
  assert.equal(p.color,p.ply===10?'b':'w');
  assert(p.legal.includes(p.foil)&&p.foil!==p.played);
});
test('analytic fit, boundaries and training-only guard',()=>{
  const result=fitScalar([[1,1],[1,.5]],.001,2);
  assert(Math.abs(result.value-Math.log(3))<1e-12);
  assert.equal(result.boundary,false);
  assert.equal(fitScalar([[1,0]],.001,2).boundary,true);
  assert.equal(fitScalar([[1,1]],.001,2).boundary,true);
  assert.throws(()=>fit([{split:'test'}]));
  assert.equal(nll(1000,0),1000);
  assert.equal(nll(-1000,1),1000);
  assert.equal(nll(1000,.5),500);
});
test('signed mates affect choice but leave paired CP tests together',()=>{
  const params={...baseline,constant:.5};
  const rows=[{cp:true,best:{cp:0},played:{cp:0},foil:{cp:0},y:1,groups:['w']},
    {cp:false,best:{mate:1},played:{mate:1},foil:{mate:-2},y:1,groups:['b']}];
  const a=metric(rows,params,'outcome',true),b=metric(rows,params,'choice',true);
  assert.equal(a.n,1); assert.equal(b.n,2);
  assert.equal(a.base,Math.LN2);
  assert(b.base<.35);
  assert.deepEqual(a.ci,[0,0]);
  assert.equal(b.gain,0);
  assert.equal(b.groups.b.status,'sparse');
  assert.equal(quality({...rows[1],top:true},baseline),100);
  assert.throws(()=>quality({...rows[1],best:{mate:0}},baseline));
  assert.deepEqual(interval([1,1,1]),[1,1]);
});
