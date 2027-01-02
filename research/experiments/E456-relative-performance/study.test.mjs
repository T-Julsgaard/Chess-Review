import test from 'node:test';
import assert from 'node:assert/strict';
import {score} from '../E452-rating-contrasts/ratings.mjs';
import {relative,earlier,method,movement,effects,link} from './relative.mjs';

const value=(x,p=.4)=>({...score(x),percentile:p});
test('round the exact difference once, including at the half step',()=>{
  const a=relative(value(1026),1024);
  assert.equal(a.signed.shown,0);assert.equal(a.separate.shown,50);
  assert.equal(relative(value(1000),1025).signed.shown,0);
  assert.equal(relative(value(1050),1025).signed.shown,50);
  assert.equal(relative(value(900),951).signed.shown,-50);
});
test('rank clamps at both extremes, no missing fallback',()=>{
  assert.equal(relative(value(900,.0001),900).rank.shown,1);
  assert.equal(relative(value(900,.9999),900).rank.shown,99);
  assert.throws(()=>relative(null,900));assert.throws(()=>relative(value(900,0),900));
});
test('earlier outcome follows chronology, not selection order',()=>{
  const a={index:1,result:1},b={index:0,result:0};
  assert.equal(earlier([a,b]),b);assert.equal(earlier([b,a]),b);
  assert.throws(()=>earlier([a,a]));
});
test('only adjacent game gaps contribute to movement',()=>{
  const p={games:[{y:800,result:1},{y:825,result:0},{y:816,result:1}]};
  const v=movement([p]);
  assert.equal(v.win.up,1);assert.equal(v.win.large,1);assert.equal(v.loss.sum,-9);
  assert.equal(v.draw.n,0);assert.equal(v.win.n,1);
});
test('distinguish correct and incorrect tie resolution from strict reversals',()=>{
  const g=(v,u)=>({rms:score(v),rmssigned:{shown:u}});
  const t=method([[g(850,50),g(850,0)],[g(900,0),g(900,50)],[g(925,0),g(850,50)]],'rms',false);
  assert.equal(t.resolved.wins,1);assert.equal(t.resolved.losses,1);
  assert.equal(t.gain,1);assert.equal(t.reverse,1);assert.equal(t.loss,1);
});
test('match the correct game in a triple and never modify estimates',()=>{
  const games=[800,810,800].map(y=>({y,start:800,rms:value(y),candidate:value(y+60),
    unsupported:false,tactics:{rate:0}}));
  const p={games,sample:'cal',pool:5,ids:null};
  const h={y:800,games:games.map(g=>({legacy:{raw:0,tactics:g.tactics,result:1}}))};
  link([p],[h]);assert.equal(games[1].candidatesigned.shown,50);
  assert.equal(games[1].candidate.raw,870);
  h.y=850;assert.throws(()=>link([p],[h]));
});
test('empty samples do not meet the minimum conditions',()=>{
  const x=effects([]);
  assert(!x.screen.candidate.general.middle&&!x.screen.rms.cal.positive);
});
