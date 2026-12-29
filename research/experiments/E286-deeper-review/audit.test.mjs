import test from 'node:test';
import assert from 'node:assert/strict';
import {select} from './sample.mjs';
import {revise,audit} from './audit.mjs';
import {verify} from './verify.mjs';
import {Chess} from '../../../lib/chess.js';

const top={first:true,near:true,tied:false,loss:0,contested:true};
const bad={...top,first:false,near:false,loss:.11};
const decisions=[...Array(8).fill(top),bad,bad];
const best={bestmove:'a2a3',score:{cp:0,wdl:[100,800,100]}};
const index=new Map([['q',[best]]]);
const outcome={slopePerPawn:.2};
test('eligibility is bounded by support, fraction and search count',()=>{
  assert.deepEqual(select(decisions),[8,9]);
  assert.deepEqual(select(decisions.slice(1)),[]);
  assert.deepEqual(select([...decisions,bad]),[]);
  assert.deepEqual(select([...Array(16).fill(top),...Array(4).fill(bad)]),[]);
  assert.deepEqual(select([...Array(12).fill(top),...Array(3).fill(bad)]),[12,13,14]);
  assert.deepEqual(select(decisions.map(d=>({...d,contested:false}))),[]);
  assert.deepEqual(select(decisions.map(d=>({...d,loss:.1}))),[]);
});
test('one recheck cannot erase a second veto and controls have no effect',()=>{
  const target={key:'q',played:best.bestmove,j:8,control:false};
  const r=revise({decisions,targets:[target]},index,outcome);
  assert(!r.card.high&&r.card.first===9);
  const a=revise({decisions,targets:[target,{...target,j:9}]},index,outcome);
  assert(!a.before.high&&a.card.high&&a.card.first===10);
  const b=revise({decisions,targets:[{...target,control:true}]},index,outcome);
  assert.deepEqual(b.card,b.before);
  assert.equal(decisions[8].loss,.11);
  assert.throws(()=>revise({decisions,targets:[target]},new Map(),outcome));
});
test('reject incomplete sample and mismatched observations',()=>{
  assert.throws(()=>audit([]));
  assert.throws(()=>verify(Chess,{history:[],played:['a2a3']},{signature:{},rows:[best]},'a','nodes19',0));
});
