import test from 'node:test';
import assert from 'node:assert/strict';
import {draw,roleFor,bucket,validate} from './panel.mjs';

const triplet=(i,stratum='midLow',role='cal',sample='general')=>
  [1,2,3].map(at=>({focal:i,role,sample,stratum,at,
    players:[{id:i,rating:1100},{id:i+'-'+at}]}));

test('general precedes supplements, only general histories calibrate',()=>{
  assert.equal(bucket({general:15999},'below'),'general');
  assert.equal(bucket({general:16000},'below'),'below');
  assert.deepEqual([0,1,2,3].map(i=>roleFor(i,'general')),['cal','test','cal','test']);
  assert.equal(roleFor(0,'below'),'test');
});

test('draw keeps entire histories and restores full stratum sizes',()=>{
  const rows=Array.from({length:500},(_,i)=>triplet(i)).flat();
  rows.push(...triplet(500,'lower'),...triplet(501,'below'),...triplet(502,'below','test','below'));
  const {selected,picked,strata}=draw(rows,'cal');
  assert.equal(strata.midLow,500);assert.equal(picked.midLow,250);
  assert.equal(selected.length,252*3);
  assert.equal(selected.reduce((n,g)=>n+g.weight,0),502*3);
  assert.equal(new Set(selected.map(g=>g.focal)).size,252);
  assert.equal(selected.filter(g=>g.weight===1).length,6);
  assert.deepEqual(draw(rows,'test').selected.map(g=>g.weight),[0,0,0]);
  assert.throws(()=>draw(triplet(1,'lower','test','lower'),'test'));
});

test('require three distinct opponents and increasing times',()=>{
  const a=triplet(1);validate(a);
  a[1].at=1;assert.throws(()=>validate(a));
  a[1].at=2;a[1].players=a[0].players;assert.throws(()=>validate(a));
});
