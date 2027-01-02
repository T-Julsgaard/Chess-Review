import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {split,votes,predict,matched,paired} from './references.mjs';

const row=(id,x,safe,part=1,extra={})=>({input:{id,x,p:.5,cell:'c'+id,
  fold:0,group:'a',part,clock:true,...extra},safe});
const q=row(0,[.5,.5],true,0).input;

test('original forecast cell and secondary partition remain intact on rounded ties',()=>{
  const fold=parseInt(hash('E404:1200:950:180+2').slice(0,8),16)%5;
  const a=split({fold,B:1210,H:975-1},180,2);
  assert.deepEqual(a,split({fold,B:1190,H:930},180,2));
  assert.equal(a.cell,'1200:950:180+2');
  assert.throws(()=>split({fold:7,B:1210,H:974},180,2));
});
test('one supporting vote for safe lower, one warning for unsafe higher, ties count once',()=>{
  const refs=[row(1,[0,0],true),row(2,[1,1],false),row(3,[0,1],true),
    row(4,[0,0],false),row(5,[1,1],true),row(6,q.x,true)];
  const v=votes(q,refs);
  assert.deepEqual([v.yes,v.no,v.lower,v.upper,v.comparable,v.ties],[2,1,3,3,5,1]);
  assert.equal(v.scores.votes,6/11);
  assert.equal(v.scores.geometry,(4+3*5/8)/11);
});
test('absent and incomparable peers never create a safety vote',()=>{
  for(const refs of [[],[row(1,[0,1],true)],[row(2,[1,1],true)]]){
    assert.equal(votes(q,refs).scores.votes,q.p);
  }
  assert.equal(votes(q,[]).scores.blend,q.p);
  assert.equal(votes(q,[]).scores.cell,.5);
});
test('reject same partition, identifier, cell and any mismatched outer model or group',()=>{
  for(const change of [{part:q.part},{id:q.id},{cell:q.cell},{fold:1},{group:'z'},{clock:false},{x:[0]}]){
    assert.throws(()=>votes(q,[row(1,[0,0],true,1,change)]));
  }
});
test('changing all labels in the query split leaves its scores and matched controls fixed',()=>{
  const rows=Array.from({length:36},(_,i)=>row(i,[i/36,.1],i%2===0,i%3,{p:.64}));
  const read=r=>matched(predict(r)).filter(t=>t.input.part===1).map(t=>[t.scores,t.use]);
  const changed=rows.map(t=>t.input.part===1?{...t,safe:true}:t);
  assert.deepEqual(read(rows),read(changed));
  assert.notDeepEqual(predict(rows)[0].scores,predict(changed)[0].scores);
});
test('matched volume preserves clock support and the random reference preserves each group',()=>{
  const rows=[row(0,[0,0],true,0,{p:.9}),row(1,[0,0],false,0),
    row(2,[0,0],false,0,{group:'b'}),row(3,[0,0],true,0,{group:'c',clock:false})];
  const a=matched(predict(rows));
  for(const key of ['votes','model','blend','cell','geometry']){
    assert.equal(a.filter(t=>t.use[key]).length,1);
    assert.equal(a[3].use[key],false);
  }
  assert.deepEqual(a.map(t=>t.use.random),[.5,.5,0,0]);
});
test('paired cluster draws are reproducible and count the full cluster once per selection',()=>{
  const rows=Array.from({length:120},(_,i)=>row(i,[0,0],true,0,{group:'g'+Math.floor(i/4)}));
  const r=paired(rows,t=>t.input.id%4,200);
  assert.deepEqual(r,{clusters:30,mean:1.5,lo:1.5,hi:1.5});
  const f=t=>t.input.id;
  assert.deepEqual(paired(rows,f,200),paired(rows,f,200));
  assert.deepEqual(paired(rows.slice(0,4),f),{clusters:1,mean:1.5});
  assert.equal(paired([],f),null);
});
