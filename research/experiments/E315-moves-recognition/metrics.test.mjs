import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {endpoints,truncate} from './review.mjs';
import {compare,signals,performance,errors} from './metrics.mjs';

const row=(value,p,extra={})=>({rating:900,result:1,tactics:{rate:0,n:20,adverse:0,...extra},
  values:{...Object.fromEntries(signals.map(k=>[k,value])),percentile:p}});
test('separate mate and same-result capture opportunities',()=>{
  const a=row(1200,.9,{mate:1}),b=row(600,.1,{missed:1,realized:1,adverse:2,rate:.1});
  const c=row(920,.5,{mate:1,offered:1});
  const t=performance([[a,b,c]]);
  assert.equal(t.positive,1);assert.equal(t.negative,2);
  assert.equal(t.material.n,1);assert.equal(t.mate.n,1);assert.equal(t.missedOnly.n,1);
  assert.equal(t.mate.percentile.both,1);assert.equal(t.exceptional.direct.high,1);
  assert.equal(compare([[a,a]]).base.rate,.5);assert.equal(compare([]).base.rate,null);
});
test('separate existing underestimates, visible ties and crossings',()=>{
  const a=row(910,.5),b=row(850,.5),c=row(1400,.9);
  a.values.direct=795;b.values.direct=835;c.values.direct=790;
  const r=errors([a,b,c]).direct;
  assert.equal(r.lowCuts,1);assert.equal(r.visibleCuts,1);assert.equal(r.visible100,1);
  assert.equal(r.crossing,2);assert.equal(r.hurt,2);
});
test('hide terminal move and stop on a repetition',()=>{
  const moves=['f2f3','e7e5','g2g4','d8h4'];
  assert.deepEqual(endpoints(Chess,{moves,side:'b'}),[2]);
  const loop=['g1f3','g8f6','f3g1','f6g8'];
  assert.deepEqual(endpoints(Chess,{side:'b',moves:[...loop,...loop,...loop]}),[2,4,6]);
  assert.equal(truncate(Chess,[{side:'w',moves},{side:'b',moves}]),null);
});
test('only equal-count excerpts leave the selector',()=>{
  const moves='e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4 b8d7 b1d2'.split(' ');
  const p=truncate(Chess,[{moves,side:'w',rating:1000},{moves,side:'b',name:'anonymous'}]);
  assert.deepEqual(p.map(x=>x.moves.length),[19,20]);
  for(const x of p)assert.deepEqual(Object.keys(x),['side','moves']);
});
