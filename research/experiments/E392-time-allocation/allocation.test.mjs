import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {order} from '../E346-choice-habits/logit.mjs';
import {alignment} from '../E349-time-evidence/timing.mjs';
import {allocation,durations,middle,recommendations} from './allocation.mjs';
import {capacity,matching,screen,cell,classify,compare} from './pairs.mjs';

const fail=()=>{throw Error('forbidden input');};
const root=ply=>({ply,bestExpected:.5,get loss(){return fail();}});
const row=(i,y)=>({i,sample:'general',y,control:'180+2',S:1150,B:950,pace:i/1000});
const indices=f=>Array.from({length:30},(_,i)=>i).filter(i=>(order(i)&1)===f);
const [a,b,c,d,e]=indices(0);
const [u,v]=indices(1);

test('lower bounds are never mistaken for capacity after matching',async()=>{
  const rows=[row(a,1200),row(b,700),row(c,900),row(d,1200),row(u,910)];
  const result=await screen(rows,fail);
  assert.equal(result.stop,'matching capacity');
  assert.equal(result.initial.counts.risk.B,2);
  assert.equal(result.initial.counts.midLowBelow.B,1);
  assert.equal(result.initial.counts.midLowLower.B,1);
  assert.equal(result.initial.candidates,4);
  const deltas=[{i:u},{control:'180+0'},{S:1250},{B:850}];
  for(const delta of deltas)assert.equal(capacity([rows[0],{...rows[1],...delta}]).report.counts.risk.B,0);
  assert.throws(()=>capacity([rows[0],rows[0]]));
});

test('matching attains cell capacity without sharing players, crossing halves or consulting signal',()=>{
  const rows=[row(a,1400),row(b,700),row(c,800),row(d,1230),row(e,1300),row(u,1170),row(v,725)]
    .map(r=>({...r,get signal(){return fail();},get rotation(){return fail();}}));
  const result=matching(rows);
  const {counts}=capacity(rows).report;
  const byId=new Map(rows.map(r=>[r.i,r]));
  assert.deepEqual(result,matching(rows));
  for(const [k,pairs] of Object.entries(result)){
    assert.equal(pairs.length,counts[k].B);
    assert.equal(new Set(pairs.flatMap(r=>[r.a,r.b])).size,pairs.length*2);
    for(const p of pairs)assert.equal(cell(byId.get(p.a)),cell(byId.get(p.b)));
  }
});

test('crossing harm is distinct from an estimate already low or tied on either scale',()=>{
  assert.equal(classify(row(a,1150)).side,1);
  assert.equal(classify(row(a,1126)).side,1);
  assert.equal(classify(row(a,1030)).side,-1);
  const crossing=classify(row(a,1090));
  assert.equal(crossing.side,0);assert(crossing.harmfulCross&&crossing.gridCross);
  assert.equal(classify({...row(a,1150),B:1140}).low,undefined);
});

test('clock tags must align, one per ply, missing and malformed inputs suppress the signal',()=>{
  const text='1. e4 {[%clk 0:03:00]} e5 {[%clk 0:02:59]} 2. Nf3 {[%clk 0:02:58]} *';
  assert.equal(alignment(text,[180,179,178],3,'w'),null);
  assert.equal(alignment(text.replace('0:02:58','0:02:57'),[180,179,178],3,'w'),'clock');
  assert.equal(alignment(text.replace(' e5',' {[%clk 0:03:00]} e5'),[180,179,178],3,'w'),'alignment');
  const roots=[root(1),root(3),root(5)];
  assert.equal(durations(null,5,'w','180+2',roots).reason,'missing');
  assert.equal(durations([180,0,180,0,180],5,'w','180',roots).reason,'control');
  assert.equal(durations([180,0,183,0,180],5,'w','180+2',roots).reason,'gain');
  assert.equal(durations([180,0,182,0,184],5,'w','180+2',roots).reason,'noElapsed');
  assert.equal(durations([0,0,0,0,0],5,'w','180+2',roots).reason,'initial');
});

test('first turn omitted, increment once, a forced move resets the boundary, opponent clocks forbidden',()=>{
  for(const color of ['w','b']){
    const offset=Number(color==='b'),clock=Array(8).fill(null),roots=[];
    for(const [i,t] of [180,182,170,165].entries()){
      const ply=offset+i*2;
      clock[ply]=t;
      Object.defineProperty(clock,ply^1,{get:fail});
      if(i!==2)roots.push(root(ply+1));
    }
    const result=durations(clock,8,color,'180+2',roots);
    assert.deepEqual(result.kept,[{ply:3+offset,log:0},{ply:7+offset,log:Math.log1p(7)}]);
    assert.equal(result.pace,Math.log1p(7)/2);
  }
});

test('pre-move pressure, probability endpoints and phase boundaries exclude unsupported pairs',()=>{
  const clock=[180,0,18,0,17,0,8],roots=[1,3,5,7].map(root);
  assert.deepEqual(durations(clock,7,'w','180+0',roots).kept.map(r=>r.ply),[3,5]);
  for(const bestExpected of [.05,.95]){
    const excluded=roots.slice();excluded[2]={ply:5,bestExpected};
    assert.equal(durations(clock,7,'w','180+0',excluded).reason,'insufficient roots');
  }
  assert.equal(allocation([{ply:20,p:.2,log:2},{ply:22,p:.5,log:1}]).reason,'no probability contrast');
});

test('two directions, ties, equal phase weight and shifted-time control',()=>{
  const first=[{ply:3,p:.1,log:3},{ply:5,p:.2,log:1}];
  const a=allocation(first);
  assert.equal(a.signal,1);assert.equal(a.rotation,-1);
  const tail=[{ply:21,p:.3,log:1},{ply:23,p:.4,log:2},{ply:25,p:.5,log:3}];
  const both=allocation([...first,...tail]);
  assert.equal(both.signal,0);assert.equal(both.pairs,4);
  assert.equal(allocation(first.map(r=>({...r,log:0}))).signal,0);
  assert.equal(allocation(first.map(r=>({...r,p:.5}))).reason,'no probability contrast');
});

test('opposite half and middle weights only, played choice does not affect contemporaneous probability',()=>{
  const weights=Array(2);
  for(const i of [a,u]){
    const f=order(i)&1;
    const w=Array(32).fill(.1),policy=Array(3);
    policy[1]=w;Object.defineProperty(policy,0,{get:fail});Object.defineProperty(policy,2,{get:fail});
    weights[1-f]=policy;
    assert.equal(middle(weights,i),w);
    const moves=last=>recommendations(Chess,['e2e4','e7e5',last],'w',['e2e4',null,'g1f3'],
      weights,i,[{ply:3,log:2}]);
    assert.deepEqual(moves('g1f3'),moves('a2a3'));
    assert.throws(()=>moves('g1g6'));
  }
});

test('pair-level resampling preserves effects and suppresses small halves',()=>{
  const pairs=[0,1,2,3].map(i=>({a:2*i,b:2*i+1,half:i%2,gap:1,band:'midLow'}));
  const signals=new Map(Array.from({length:8},(_,i)=>[i,{signal:1-i%2,rotation:0}]));
  const c=compare(pairs,signals,80);
  assert.equal(c.limits.signal.lower,1);assert.equal(c.limits.difference.lower,.5);
  assert.equal(c.pass,true);
  assert.equal(compare(pairs.slice(0,3),signals,80).pass,false);
});
