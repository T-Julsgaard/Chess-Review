import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {opening,reference,weight,lookup,calibrate,correct} from './openings.mjs';
import {coverage,summary} from './compare.mjs';

const line='g1f3 g8f6 d2d4 d7d5 c2c4 e7e6 b1c3 f8e7 c1g5 e8g8 e2e3 b8d7 a1c1 c7c6 f1d3 d5c4 d3c4 f6d5 g5e7 d8e7'.split(' ');
test('merge transpositions and retain direction for each focal color',()=>{
  const alt=['d2d4','d7d5','g1f3','g8f6',...line.slice(4)];
  const a=opening(Chess,line,'w'),b=opening(Chess,alt,'w');
  assert.deepEqual(a.own[2],b.own[2]);
  assert.notDeepEqual(a.own[1],b.own[1]);
  assert.deepEqual(opening(Chess,line,'b').opposite,a.own);
  assert.throws(()=>opening(Chess,['a1a8',...line.slice(1)],'w'));
});
test('repeating a position within a game cannot inflate its count',()=>{
  const repeated='g1f3 g8f6 f3g1 f6g8'.split(' ');
  const p=opening(Chess,[...repeated,...line.slice(0,16)],'w');
  assert.equal(p.own.filter(([k])=>k===p.own[0][0]).length,1);
});
test('one distinct history vote per position and exact two-band minimum',()=>{
  const rows=Array.from({length:31},(_,i)=>({i,y:i<15?999:i<30?1000:1800}));
  const slots=new Map(rows.map(({i})=>[i,[{own:[['p','a']]},{own:[['p','b']]}]]));
  assert.equal(reference(rows.slice(1),slots,'own').size,0);
  const t=reference(rows,slots,'own').get('p');
  assert.deepEqual(t.n,[15,15]);assert.deepEqual(t.moves.get('a'),[15,15]);
  assert.equal(t.moves.has('b'),false);
});
test('neutral for unseen or equal rates, positive for intermediate preference',()=>{
  const t={n:[20,40],moves:new Map([['a',[2,4]],['b',[1,8]]])};
  assert.equal(weight(t,'a'),0);assert.equal(weight(t,'other'),0);assert(weight(t,'b')>0);
});
test('average within each game first and require two supported games',()=>{
  const t={n:[40,40],moves:new Map([['a',[2,9]],['b',[9,2]]])};
  const refs={own:new Map([['s',t],['r',t]]),opposite:new Map()};
  const a={own:[['s','a',2],['r','a',8]],opposite:[]},b={own:[['s','b',0]],opposite:[]};
  const v=lookup([a,b],refs);
  assert.equal(v.own.value,0);assert.equal(v.own.late,1);
  assert.equal(lookup([a],refs).own.value,null);
  assert.equal(coverage([{features:v}]).opposite.supported,0);
});
test('residual correction uses supported rows only and falls back without coverage',()=>{
  const rows=Array.from({length:20},(_,i)=>({i,B:1200,H:1200,plain:1200,pace:1200,y:1100+i*10}));
  const f=new Map(rows.map(({i})=>[i,{own:{value:i-10},opposite:{value:10-i}}]));
  const fits=calibrate(rows,f),r=rows[0];
  const features={own:{value:null},opposite:f.get(0).opposite};
  const scores=correct({...r,y:NaN},features,fits);
  assert.equal(scores.plain.own,1200);assert(scores.pace.opposite<1200);
  assert(fits.pace.own.slope>0&&fits.pace.opposite.slope<0);
  assert.equal(summary([{...r,scores,features}],'plain',true).own.gain,0);
});
test('protect display ties when scoring a real downward change',()=>{
  const r={B:1200,y:1199,pace:1200,features:{own:{value:1},opposite:{value:null}},
    scores:{pace:{own:1150,opposite:1200}}};
  assert.equal(summary([r],'pace',true).own.unsafeRank,1);
  assert.equal(summary([r],'pace',false).own.unsafeRank,0);
})
