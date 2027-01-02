import assert from 'node:assert/strict';
import test from 'node:test';
import {Chess} from '../../../lib/chess.js';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {flag,table,revise,check} from './audit.mjs';

function player(y=1200,weight=1){
  const games=[1,2,1].map((adverse,i)=>{
    const n=25,account=50*Math.round(y/50);
    const scores={minimum:20,account,shipped:account,fiveSoft:account,fresh:account,
      rms:account+[300,-300,0][i],worst:account,blend:account};
    return {n,result:i===1&&weight?0:1,actual:scores,fixed:{...scores},
      tactics:{n,adverse,rate:adverse/n,missed:0,offered:Number(i===1),
        mate:Number(i===0),realized:Number(i===1)}};
  });
  return {y,weight,games};
}
test('verify the final position and reject a wrong side or event',()=>{
  const moves=['f2f3','e7e5','g2g4','d8h4'];
  const {events,...facts}=audit(Chess,moves,'b');
  assert.equal(flag(Chess,moves,'b',facts,events),0);
  assert.throws(()=>flag(Chess,moves,'w',facts,events));
  assert.throws(()=>flag(Chess,moves,'b',facts,events.slice(1)));
  assert.throws(()=>flag(Chess,moves,'b',{...facts,mate:0},events));
});
test('a newly clean mate changes material and widest contrast, with no change to scores',()=>{
  const rows=[player(),player(600,0),player(2200)],before=structuredClone(rows);
  const {revised,movement:m}=revise(rows,Uint8Array.from([1,0,0,1,0,0,0,0,0]));
  assert.deepEqual(rows,before);
  assert.equal(m.general.players,2);assert.equal(m.under2000.players,1);
  assert.equal(m.general.all.entry,1);assert.equal(m.supplement.material.entry,1);
  assert.equal(m.general.mate.aligned,2);assert.equal(m.general.same.entry,0);
  assert.equal(m.below.corrected,1);assert.equal(m.general.material.entry,0);
  assert.equal(revised[0].games[0].actual,rows[0].games[0].actual);
  assert.equal(revised[0].games[0].tactics.adverse,0);
  assert.throws(()=>revise(rows,[1]));
  assert.throws(()=>revise([player()],[0,1,0]));
});
test('retain E335 paired calculations and reject changed game bins or mate controls',()=>{
  const rows=Array.from({length:44},(_,i)=>player(i%2?1100:1600));
  const {revised,movement}=revise(rows,rows.flatMap(()=>[1,0,0]));
  const old=table(rows,{}),next=table(revised,{});
  check(old,next,movement);
  assert.equal(next.groups.under2000.all.actual.paired.shipped.n,44);
  assert.equal(next.groups.under2000.all.actual.paired.shipped.point,.5);
  for(const key of ['bins','mate']){
    const bad=structuredClone(next);
    bad.groups.general[key]={};
    assert.throws(()=>check(old,bad,movement));
  }
});
