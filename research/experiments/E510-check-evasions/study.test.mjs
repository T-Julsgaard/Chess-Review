import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {costly,choice} from './check.mjs';
import {aggregate,maximum,match,paired} from './assessment.mjs';

const fen='k3r3/8/8/8/8/8/3B4/4K3 w - - 0 1';

test('interposing a bishop loses it, king exits do not, and evaluating all exits restores state',()=>{
  const b=new Chess(fen),legal=b._moves(),find=u=>legal.find(m=>uci(m)===u);
  const best=find('e1f1'),played=find('d2e3');
  assert.equal(legal.length,4);
  for(const m of legal){
    const copy=new Chess(fen);
    copy.move(uci(m));
    const reply=new Chess(copy.fen());
    const canWin=reply.moves({verbose:true}).some(r=>r.captured==='b');
    assert.equal(canWin,m===played);
    assert.deepEqual(choice(b,legal,best,m),{unsafe:canWin,fraction:.25});
    assert.equal(b.fen(),fen);
  }
  assert.equal(choice(b,legal,played,best),null);
  assert.throws(()=>choice(b,legal,null,played));
});

test('quiet positions, forced moves and unexposed escapes give no evidence',()=>{
  for(const [pos,count,check] of [[new Chess().fen(),20,false],
    ['7k/8/8/8/8/8/8/K6r w - - 0 1',2,true],
    ['7k/8/8/8/8/1b6/8/K6r w - - 0 1',1,true]]){
    const b=new Chess(pos),legal=b._moves();
    assert.equal(b.isCheck(),check);assert.equal(legal.length,count);
    assert.equal(choice(b,legal,legal[0],legal[0]),null);
  }
});

test('both loss scales must pass the same cutoff',()=>{
  assert(costly(.1,.1-1e-13));
  assert(!costly(.1,.099));
  assert(!costly(.09,.2));
});

test('missing opportunities are distinct from successful escapes',()=>{
  const g={n:17,errors:3,checks:1,opportunities:0,exposed:0,costly:0,danger:0};
  assert.equal(aggregate([g,g,g]).risk,null);
  assert.equal(aggregate([g,g,{...g,opportunities:1,danger:.25}]).risk,.25);
  assert.throws(()=>aggregate([g,g,{...g,costly:1}]));
});

test('depth envelope stops when deeper choices overshoot or start too low',()=>{
  const t={B:1250,H:1000,R:1200,n:4,y:1090,safe:true};
  assert.deepEqual(maximum(t),{grid:100,raw:100});
  assert.deepEqual(maximum({...t,y:1190,safe:false}),{grid:0,raw:0});
  assert.deepEqual(maximum({...t,y:1220,safe:false}),{grid:0,raw:0});
});

const row=(i,event=true,p=.5,patch={})=>({i,p,clock:true,safe:event,y:850,
  stats:{rate:.2,risk:.4,opportunities:1,costly:Number(event),...patch}});

test('nearest eligible match, no reuse, no labels in assignment',()=>{
  const rows=[row(0),row(1,false,.53),row(2,false,.51),row(3,false,.6),
    row(4,false,.5,{opportunities:0}),row(5,false,.5,{risk:.7}),
    row(6,false,.5,{rate:.24}),{...row(7,false),clock:false}];
  const a=match(rows);
  assert.equal(a.edges,2);assert.deepEqual(a.pairs,[[0,2]]);
  assert.deepEqual(a,match(rows.map(r=>({...r,safe:!r.safe,y:1200}))));
  assert.equal(paired(rows).gain.mean,1);
});

test('discordant pairs, ties, minimum support and deterministic intervals',()=>{
  const pairs=Array.from({length:50},(_,i)=>[row(i*2),row(i*2+1,false)]).flat();
  const a=paired(pairs);
  assert.equal(a.beginners,50);assert.equal(a.cue.lo,1);assert.equal(a.base.mean,.5);
  assert.equal(a.gain.lo,.5);assert(a.pass);
  assert.deepEqual(a,paired(pairs.slice().reverse()));
  pairs[0].safe=false;
  assert.equal(paired(pairs).discordant,49);
  assert.equal(paired(pairs).pass,false);
});
