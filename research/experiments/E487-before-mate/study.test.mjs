import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {move} from '../E474-alternative-mates/proof.mjs';
import {warning} from '../E480-search-warnings/panel.mjs';
import {qualify,scan} from './panel.mjs';
import {before,replay} from './legal.mjs';
import {assess,summarize} from './measure.mjs';

const game=events=>({old:0,switches:{peers:{combined:{chrono:1}}},events});
const offer=(bestMate,both=false)=>({bestMate,immediate:true,prediction:{both}});
const win={packed:['a1b1',null,1]},lost={packed:['a1b1',null,-4]};
const mate={packed:['a1c1',null,-1]},draw={packed:['a1d1',0,null,0,1000,0]};
test('qualification requires every offer and the unchanged material check',()=>{
  const pick=a=>qualify(game(a),'peers');
  assert.equal(pick([offer(-2),offer(-3)]),1);
  for(const x of [0,1,-1,null])assert.equal(pick([offer(-3),offer(x)]),0);
  assert.equal(pick([offer(-3,true)]),0);
  assert.equal(pick([offer(-2),{immediate:false,prediction:{both:true}}]),0);
  assert.equal(pick([{immediate:false,prediction:{both:false}}]),1);
});
test('input ends before the played move and a safer move must exist',()=>{
  const b=new Chess(),history=['f2f3','e7e5'];
  for(const u of history)b.move(move(u));
  const q={history,played:'g2g4',fen:b.fen()};
  assert.equal(before(Chess,q).fen(),b.fen());
  assert.throws(()=>before(Chess,{...q,played:'e2e4'}));
  assert.throws(()=>before(Chess,{...q,history:[]}));
  assert.throws(()=>replay(Chess,[{q:0,high:true}],[q],[]));
});
test('checked and unchecked offers retain the same denominator',()=>{
  const rec={events:[{},{...warning({cp:0,wdl:[0,1000,0]},{mate:-1}),offered:true}],high:false};
  const line=['f2f3','e7e5','g2g4'],packed=[null,null,[['e2e4',0,null,0,1000,0],['g2g4',null,-1]]],q=[];
  const run=()=>scan(Chess,line,'w',packed,rec,q,3);
  assert.equal(run()[0].q,null);
  rec.high=true;assert.equal(run()[0].q,0);
  assert.deepEqual(q[0].history,line.slice(0,2));
  rec.high=false;packed[2][0]=['e2e4',null,-3];
  rec.events[1]={...warning({mate:-3},{mate:-1}),offered:true};
  assert.equal(run()[0].q,1);
});
test('forced loss, ability to hold and contradictory searches stay separate',()=>{
  const f=(a,b)=>assess({sf19:[a,mate],sf18:[b,mate]});
  const a=f(lost,lost),b=f(lost,draw),c=f(win,draw);
  assert(a.low&&a.longer&&a.immediate&&!a.viable);
  assert(b.split&&b.either&&!b.longer&&b.forced===1);
  assert(c.large&&c.viable&&!c.low);
  const x=summarize([a,b,c,null].map((deep,i)=>({gameId:Math.floor(i/2),deep,delayed:true})));
  assert.equal(x.events,4);assert.equal(x.games,2);assert.equal(x.deep,3);
  assert.equal(x.one,1);assert.equal(x.neither,1);assert.equal(x.verified,0);
});
test('a later search can disagree on both the forced loss and the played move',()=>{
  const a=assess({sf19:[lost,mate],sf18:[draw]});
  assert.equal(a.immediate,false);assert.equal(a.forced,1);assert(!a.longer);
});
