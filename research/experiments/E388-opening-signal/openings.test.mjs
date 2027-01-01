import test from 'node:test';
import assert from 'node:assert/strict';
import {prefixes,fit,crossfit,adjustment,evaluate} from './openings.mjs';
import {fold} from '../E380-tail-information/tails.mjs';

const line='e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5'.split(' ');
const alternative='d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7'.split(' ');
const slots=(i,color='w')=>prefixes(i%2?line:alternative,color);

test('only the first four moves per side, with preceding context',()=>{
  const a=prefixes(line,'w'),b=prefixes([...line,'a2a3'],'b');
  assert.deepEqual(a.opposite,b.own);
  assert.deepEqual(a.own,b.opposite);
  assert.deepEqual(b.own[0],['e2e4 ','e7e5']);
  assert.deepEqual(a.own[0],['','e2e4']);
  assert.equal(a.own.length,4);
  assert.throws(()=>prefixes(line,'blue'));
  assert.throws(()=>prefixes(['X',...line],'w'));
  assert.throws(()=>prefixes(line.slice(1),'b'));
});
test('support counts include alternatives, and smoothing uses the move count',()=>{
  assert.equal(adjustment({n:100,sum:2000},20,1800),20);
  assert.equal(adjustment({n:100,sum:0},80,0),0);
  assert.equal(adjustment({n:99,sum:0},20,0),null);
  assert.equal(adjustment({n:100,sum:0},81,0),null);
  assert.equal(adjustment({n:100,sum:0},19,0),null);
});
test('an unsupported continuation contributes zero and cannot borrow an earlier turn',()=>{
  const rows=Array.from({length:200},(_,i)=>({y:i%2?1700:1300,B:1500,slots:slots(i)}));
  const white=fit(rows,'own'),black=fit(rows,'opposite');
  assert.equal(white.proof.groups,2);
  assert.equal(black.proof.groups,0);
  const a=white.score(slots(1).own);
  assert.equal(a.hits,1);assert(Math.abs(a.delta-100/3)<1e-10);
  assert.equal(white.score(slots(0).own).delta,-a.delta);
  assert.deepEqual(black.score(slots(0).opposite),{hits:0,delta:0});
});
test('neither a held player nor a supplemental one can change a held forecast',()=>{
  const rows=Array.from({length:720},(_,i)=>({sample:i===719?'below':'general',
    y:i===719?670:i%2?1700:1300,B:1500,current:1600,color:'w',slots:slots(i)}));
  const a=crossfit(rows);
  const f=fold(0),j=a.proof.slice(0,f).reduce((s,v)=>s+v.held,0);
  rows[0].y=873;rows[719].y=765;
  const b=crossfit(rows);
  assert.deepEqual(a.proof[f],b.proof[f]);
  assert.equal(b.all[j].y,873);
  assert.equal(a.all[j].own,b.all[j].own);
  assert.equal(a.all[j].opposite,b.all[j].opposite);
  assert.notDeepEqual(a.proof[5],b.proof[5]);
  assert.equal(b.proof[5].train,719);
  assert.throws(()=>crossfit([...rows,rows[0]]));
});
test('missing support and further visible reductions veto a recommendation',()=>{
  const rows=Array.from({length:360},(_,i)=>({sample:'general',y:650+(i%6)*300,B:1200,
    current:1250,color:i%2?'w':'b',own:1150,opposite:1200,hits:{own:0,opposite:0}}));
  const all=crossfit(rows.map((row,i)=>({...row,slots:slots(i)}))).all;
  const sample=[...all.map((q,i)=>({...q,...rows[i]})),
    {...rows[0],band:'below',sample:'below'},{...rows[1],band:'lower',sample:'lower'}];
  const r=evaluate(sample,100);
  assert(r.screen.info.includes('below support'));
  assert(r.screen.point.includes('vsB shown general further'));
  assert(!r.screen.passesPoint);
});
