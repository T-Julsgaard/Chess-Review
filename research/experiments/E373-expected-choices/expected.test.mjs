import assert from 'node:assert/strict';
import test from 'node:test';
import {pinned} from '../E284-high-ratings/source.mjs';
import {names} from '../E346-choice-habits/choices.mjs';
import {order} from '../E346-choice-habits/logit.mjs';
import {expected,opportunities,recommendations,cell,phases,history} from './expected.mjs';
import {mechanism} from './mechanism.mjs';
import {augment} from './fit.mjs';

const {Chess}=await import(pinned('lib/chess.js'));
const vector=(pawn=0)=>names.map(k=>k==='pawn'?pawn:0);
const weights=[[vector(-2),vector(Math.log(2)),vector(-3)],
  [vector(-4),vector(Math.log(3)),vector(-5)]];
const near=(x,y)=>assert(Math.abs(x-y)<1e-12);
const blank=()=>cell([]);
const positive=(n=1)=>cell(Array.from({length:2*n},(_,i)=>i<n?{p:.1,e:0}:{p:.4,e:1}));
const negative=()=>cell([{p:.1,e:1},{p:.4,e:0}]);
const make=c=>history([[c,blank()],[blank(),blank()],[blank(),blank()]]);

test('probability uses the opposite-fold middle policy regardless of selected piece',()=>{
  const seen=new Set();
  for(let i=0;i<20;i++){
    const fold=order(i)&1;
    seen.add(fold);
    const k=fold?2:3;
    for(const move of ['g1f3','e2e4']){
      const {roots}=opportunities(Chess,[move],'w',['e2e4'],weights,i);
      near(roots[0].p,k/(16*k+4));
    }
  }
  assert.equal(seen.size,2);
});

test('prefix score excludes restricted search, actual choice and future moves',()=>{
  const blocked=()=>{throw Error('forbidden input');};
  const first=['b8c6'];
  Object.defineProperty(first,1,{get:blocked});
  const pair=[first];
  Object.defineProperty(pair,1,{get:blocked});
  const packed=[null,pair,null];
  const bests=recommendations(packed);
  assert.deepEqual(bests,[null,'b8c6',null]);
  const a=opportunities(Chess,['d2d4','b8c6','d4d5'],'b',bests,weights,1);
  const b=opportunities(Chess,['d2d4','d7d5','c2c4'],'b',bests,weights,1);
  assert.deepEqual(a.roots,b.roots);
  assert.notDeepEqual(a.check,b.check);
  const before=structuredClone(a.roots);
  for(const loss of [0,.5])phases(a.roots,[{eligible:true,ply:2,legalChoices:20,bestExpected:.5,loss}]);
  assert.deepEqual(a.roots,before);
});

test('ties, extreme logits, missing options and missing roots',()=>{
  const legal=['a7a8r','a7a8q','a7a8n'],x=[vector(),vector(1),vector(1)];
  assert.equal(expected(vector(1000),x,legal,legal[1]),.5);
  assert.equal(expected(vector(1000),x,legal,legal[2]),.5);
  assert.equal(expected(vector(),x,legal,legal[0]),1/3);
  assert.throws(()=>expected(vector(),x,legal,'a7a8b'));
  assert.throws(()=>expected(vector(NaN),x,legal,legal[0]));
  assert.throws(()=>expected(vector(),x.slice(1),legal,legal[0]));
  assert.throws(()=>opportunities(Chess,['d2d4'],'w',[null],weights,0));
  assert.throws(()=>opportunities(Chess,['d2d4'],'b',['d2d4'],weights,0));
});

test('contested endpoints, loss cutoff, phase boundary and misalignment',()=>{
  const roots=[15,17,19,21,23].map((ply,i)=>({ply,p:i/10,n:20}));
  const moves=roots.map(({ply},i)=>({eligible:true,ply:ply+1,legalChoices:20,
    bestExpected:[.05,.95,.5,.5,.5][i],loss:[0,.2,.1-1e-13,.1-1e-10,.1][i]}));
  const [early,late]=phases(roots,moves);
  assert.equal(early.margins.n,1);assert.equal(early.margins.errors,1);
  assert.equal(early.signal,null);
  assert.equal(late.margins.n,2);assert.equal(late.margins.errors,1);
  assert(late.signal.association>0);
  assert.throws(()=>phases(roots,moves.slice(1)));
  assert.throws(()=>phases(roots,moves.toReversed()));
  moves[0].loss=NaN;
  assert.throws(()=>phases(roots,moves));
});

test('no unequal pairs gives neutral association but explicit support fields',()=>{
  const c=cell([{p:.5,e:1},{p:.5,e:0},{p:.5+1e-13,e:1}]);
  assert.equal(c.signal,null);
  const op=make(c);
  assert.equal(op.ties,3);assert.equal(op.games,0);
  assert.equal(op.association,0);assert.equal(op.margins.opp00_pairs,0);
  assert.equal(op.margins.opp00_n,3);
  assert.throws(()=>history([[c,c]]));
});

test('same margins can hide opposite conditional signs, only the joint arm sees them',()=>{
  const a=make(positive()),b=make(negative());
  assert.deepEqual(a.margins,b.margins);
  near(a.association,.15/7);near(b.association,-a.association);
  for(const op of [a,b])Object.defineProperty(op,'rating',{get(){throw Error('label');}});
  assert.deepEqual(augment({},a,'matched'),augment({},b,'matched'));
  assert.notDeepEqual(augment({},a,'joint'),augment({},b,'joint'));
  delete a.margins.opp00_n;a.margins.rating=1220;
  assert.throws(()=>augment({},a,'matched'));
  assert.throws(()=>augment({},a,'joint'));
});

test('equal weighting across supported phases and games irrespective of length',()=>{
  const op=history([[positive(60),negative()],[negative(),blank()],[blank(),blank()]]);
  assert.equal(op.games,2);assert.equal(op.pairs,3602);
  near(op.upper,.25);near(op.lower,.75);
  near(op.association,((positive(60).signal.association+negative().signal.association)/2+
    negative().signal.association)/2);
});

test('signed paired rates and uncertainty preserve player units and unsupported cases',()=>{
  const row=(y,c)=>({y,role:'cal',sample:'general',weight:1,op:make(c)});
  const rows=[row(650,positive(40)),row(650,negative()),row(650,blank()),
    row(1200,negative()),row(1250,negative()),row(900,positive())];
  const m=mechanism(rows,1000);
  assert.deepEqual(m,mechanism(rows,1000));
  assert.equal(m.groups.below.unsupported,1);
  assert.deepEqual(m.groups.below.difference,{value:0,lower:-1,upper:1});
  assert.deepEqual(m.contrasts.belowMinusmidLow,{value:1,lower:0,upper:2});
  assert.deepEqual(m.groups.lower.difference,{value:1,lower:null,upper:null});
  assert.equal(m.groups.midHigh.difference.value,null);
  assert.throws(()=>mechanism([{...rows[0],role:'fit'}]));
});
