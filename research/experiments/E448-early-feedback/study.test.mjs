import test from 'node:test';
import assert from 'node:assert/strict';
import {select,localize,paired,summarize,screen} from './feedback.mjs';

const choices=()=>Array.from({length:14},(_,ply)=>({ply,best:[.5,.5],loss:0,
  realized:false,missedMate:false,offeredMate:false,adverse:false}));
test('decision ten counts, decision eleven cannot trigger',()=>{
  const x=Array(14).fill(0);x[10]=.9;
  assert.equal(select(x),-1);x[9]=.3;assert.equal(select(x),9);
  x[1]=.31;assert.equal(select(x),1);
  assert.throws(()=>select(x.slice(0,9)));assert.throws(()=>select([NaN,...x]));
});
test('select before looking at legal evidence and keep unconfirmed cases',()=>{
  const rows=choices();rows[1].loss=.31;rows[1].adverse=true;
  rows[4].loss=.9;rows[4].realized=true;
  const note=localize(rows);
  assert.equal(note.i,1);assert(!note.confirmed&&note.broad&&note.peak&&note.changed);
  assert.equal(note.reference,1/9);assert.equal(note.controls,9);
});
test('only the exact decision receives credit, even when both indicators coincide',()=>{
  const rows=choices();rows[2].loss=.4;rows[2].missedMate=true;rows[2].realized=true;
  const r=summarize([{id:1,note:localize(rows)},{id:1,note:null}]);
  assert.equal(r.n,1);assert.equal(r.total,2);assert.equal(r.hits,1);assert.equal(r.paired.gain,1);
  assert.equal(r.paired.players,1);assert.equal(r.coverage,.5);
});
test('both scales required and events past ten excluded from the control',()=>{
  const a=choices();a[0].loss=.5;a[0].best=[.7,.5];a[11].offeredMate=true;
  assert.equal(localize(a).reference,null);
  a[2].best=[.6,.6];a[2].offeredMate=true;
  const note=localize(a);
  assert.equal(note.controls,1);assert.equal(note.reference,1);
  assert.equal(note.others,1/9);
});
test('draws keep players together, abstentions and unmatched games stay visible',()=>{
  const a=Array.from({length:100},(_,i)=>({id:i>>1,note:{reference:0,confirmed:i%3===0}}));
  a.push({id:50,note:null},{id:50,note:{reference:null,confirmed:true}});
  const r=paired(a,448);assert.equal(r.players,51);assert.equal(r.contributors,50);
  assert.equal(r.n,100);assert.equal(r.hits,34);assert(r.ci[0]>0);
  assert.deepEqual(r,paired(a,448));assert.equal(paired(a.slice(0,50),448).ci,null);
  assert.equal(paired([],448).gain,null);
});
test('beginner support cannot override an intermediate harm or a negative long-game comparison',()=>{
  const group=()=>({total:{rate:.6,paired:{ci:[.2,.7],contributors:45}},
    pairs:{all:{extra:1,confirmedExtra:1},longPair:{extra:1}}});
  const part=()=>({below:group(),lower:group(),midLow:group(),midHigh:group()});
  const cal=part(),general=part();
  assert(screen({cal,general}).advance);
  cal.midLow.pairs.all.extra=-1;assert(!screen({cal,general}).advance);
  cal.midLow=group();general.lower.pairs.longPair.extra=-1;assert(!screen({cal,general}).advance);
});
