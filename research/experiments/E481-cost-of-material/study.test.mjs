import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {locate,link,finishes} from './panel.mjs';
import {classify,summary,compare,game} from './material.mjs';

const line=['e2e4','e7e5','d1h5','b8c6','h5f7','e8f7'];
const move=(a,b)=>({best:a,played:b,curveBest:a,curvePlayed:b,realized:true});
const record=events=>({indexed:true,events,risk:{n:events.length,realized:events.filter(e=>e.realized).length},
  unproved:events.some(e=>e.missed&&!e.depth)});
test('reply-first audit reproduces E294, including truncated games and both colors',()=>{
  for(const color of ['w','b'])for(let i=2;i<=line.length;i++){
    const a=locate(Chess,line.slice(0,i),color);
    const b=audit(Chess,line.slice(0,i),color);
    assert.deepEqual(a,{n:b.n,hits:b.events.flatMap((e,j)=>e.realized?[j]:[])});
  }
  assert.deepEqual(locate(Chess,line,'w').hits,[2]);
});
test('unindexed losses require evidence and indexed decisions must match',()=>{
  const g={risk:{n:3,realized:1},events:[{},{},{}],indexed:false};
  assert.throws(()=>link(g,[]));assert.throws(()=>link(g,[3]));
  link(g,[2]);assert.equal(g.events[2].realized,true);
  assert.throws(()=>link(g,[0]));
});
test('classification separates top choices, retained wins and severe losses on both scales',()=>{
  assert.equal(classify({...move(1,1),top:true}),'top');
  assert.equal(classify(move(1,.95)),'winning');assert.equal(classify(move(.05,0)),'lost');
  assert.equal(classify(move(.7,.4)),'severe');assert.equal(classify(move(.7,.6)),'substantial');
  assert.equal(classify({...move(.7,.3),curvePlayed:.68}),'other');
  assert.equal(game(['top','winning']),'protected');assert.equal(game(['top','lost']),'other');
  assert.equal(game(['substantial','top','severe']),'severe');
});
test('multiple losses count once per game with the worst qualifying decline',()=>{
  const a=summary([record([{...move(.9,.9),top:true},move(.7,.6)]),record([move(1,.96)])]);
  assert.equal(a.games,2);assert.equal(a.events,3);assert.equal(a.mixed,1);
  assert.equal(a.tally.protected,1);assert.equal(a.tally.substantial,1);assert.equal(a.onlyTop,0);
});
test('each missed finish is joined to its exact certificate including unresolved events',()=>{
  const g=record([{missed:true,playedMate:4},{missed:true,playedMate:3}]);
  g.risk.missed=2;
  const facts=[{yBand:1,corrected:g.risk,incidents:[{ply:3,decision:1,missed:true},{ply:7,decision:2,missed:true}]}];
  const proof=[{i:0,ply:3,depth:1},{i:0,ply:7,depth:0,stopped:true}];
  assert.throws(()=>finishes([{games:[g]}],facts,proof.slice().reverse()));
  finishes([{games:[g]}],facts,proof);
  assert.deepEqual(summary([g]).unresolved,{games:1,events:1,budget:1,mate:1,winning:0,other:0});
});
test('paired bootstrap handles two groups per player and undefined denominators',()=>{
  const p={stratum:'a',weight:2,games:[{k:0,risk:{realized:1,n:20}},{k:1,risk:{realized:2,n:20}}]};
  const a=compare([p],g=>g.k,481);assert.equal(a.delta,-50);assert.deepEqual(a.ci,[-50,-50]);
  const b=compare([p],()=>0,481);assert.equal(b.missing,5000);assert.equal(b.ci,null);
});
