import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {classify,exposure,material} from './material.mjs';
import {match,paired,summary} from './compare.mjs';

const pinned='k3r3/8/8/8/3p4/2B5/P3N3/4K3 w - - 0 1';
const discovered='7k/8/b7/8/2P5/3R4/8/7K w - - 0 1';
function find(b,move){
  const m=b._moves().find(v=>uci(v)===move);
  assert(m,move);
  return m;
}
function event(fen,played,best){
  const b=new Chess(fen),before=b.fen();
  const outcome=classify(b,find(b,played),find(b,best));
  assert.equal(b.fen(),before);
  return outcome;
}

test('illegal pinned recapture and actual legal defense differ',()=>{
  assert.equal(event(pinned,'a2a3','c3d2'),'attacked');
  assert.equal(event(pinned.replace('k3r3','k7'),'a2a3','c3d2'),null);
  assert.equal(event(pinned,'a2a3','a2a4'),null);
});

test('moving a blocker can expose another piece in either orientation',()=>{
  assert.equal(event(discovered,'c4c5','d3d2'),'newly');
  assert.equal(event('7k/8/3r4/2p5/8/B7/8/7K b - - 0 1','c5c4','d6d7'),'newly');
});

test('the moving piece itself and compensated material do not count',()=>{
  assert.equal(event('7k/8/b7/8/8/8/3R4/7K w - - 0 1','d2d3','d2e2'),null);
  assert.equal(event('7k/8/8/8/1p1p4/P1B5/8/7K w - - 0 1','a3b4','c3d2'),null);
});

test('a profitable capture with a legal recapture cannot pass strict evidence',()=>{
  const b=new Chess('7k/8/8/8/3p4/2Q5/P2P4/7K w - - 0 1');
  const move=find(b,'a2a3');
  assert.equal(exposure(b,move,true).targets.size,0);
  assert.equal(exposure(b,move,false).targets.size,1);
});

test('capture-promotion credit and mating replies use legal continuations',()=>{
  const b=new Chess('7k/8/8/8/8/8/1p5P/R6K w - - 0 1');
  assert.equal(exposure(b,find(b,'h2h3'),true).targets.size,1);
  const c=new Chess('7k/5Q2/6K1/8/8/8/p7/8 b - - 0 1');
  assert.equal(exposure(c,find(c,'a2a1n'),false).mating,true);
});

test('require engine loss, align legal choices and reject an illegal choice',()=>{
  class Setup extends Chess {constructor(){super(discovered);}}
  const x={eligible:true,ply:1,legalChoices:new Setup()._moves().length,top:false};
  const run=(loss,move='d3d2')=>material(Setup,['c4c5'],'w',[{...x,loss}],[[[move]]]);
  assert.equal(run(.099).newly,0);
  assert.equal(run(.10).newly,1);
  assert.throws(()=>run(.2,'h1h5'));
});

test('repetition counts games and keeps event types separate',()=>{
  const game={other:2,n:25,costly:3,loss:1,newly:1,attacked:1};
  const zero={...game,newly:0,attacked:0};
  assert.equal(summary([game,zero,zero]).repeat,0);
  assert.equal(summary([game,zero,game]).repeat,1);
});

test('pair disjoint histories without labels, preserve broader count and calipers',()=>{
  const data=Array.from({length:6},(_,j)=>({j,y:j%2?1400:900,pace:1250,B:1270,H:900,
    stats:{other:j===5?2:1,strict:1-j%2,costly:3,n:100,loss:3}}));
  const result=match(data,'pace','strict');
  assert.deepEqual(result.pairs,[[0,1],[2,3]]);
  assert.deepEqual(match(data.map(r=>({...r,y:550})),'pace','strict'),result);
  const score=paired(data,'pace','strict');
  assert.equal(score.correct,2);
  assert.equal(score.ordering.lower,1);
  data[1].stats.costly+=4;
  assert.equal(match(data,'pace','strict').pairs.length,1);
});
