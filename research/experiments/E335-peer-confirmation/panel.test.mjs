import test from 'node:test';
import assert from 'node:assert/strict';
import {draw,validate,quota} from './panel.mjs';
import {months} from './source.mjs';

const triplet=(i,stratum='midLow',role='test',sample='general')=>
  [1,2,3].map(at=>({focal:i,role,sample,stratum,at,
    players:[{id:i,rating:stratum==='below'?700:1100},{id:i+'-'+at}]}));

test('confirmation only and additional beginner cases never enter general totals',()=>{
  assert.equal(quota(months[0]).general,8000);
  assert.throws(()=>quota('2026-08'));
  const rows=[...triplet(1),...triplet(2,'below'),...triplet(3,'below','test','below')];
  const {selected,picked,strata}=draw(rows,'test');
  assert.deepEqual(picked,strata);
  assert.equal(strata.below,1);
  assert.equal(selected.length,9);
  assert.deepEqual(selected.map(g=>g.weight),[1,1,1,1,1,1,0,0,0]);
  assert.throws(()=>draw(rows,'fit'));
  assert.throws(()=>draw(triplet(1,'midLow','test','midLow'),'test'));
  assert.throws(()=>draw(triplet(1,'midLow','cal'),'test'));
});

test('reject incomplete, unordered and repeated opponents',()=>{
  const a=triplet(1);validate(a);
  assert.throws(()=>validate(a.slice(1)));
  a[1].at=1;assert.throws(()=>validate(a));
  a[1].at=2;a[1].players=a[0].players;assert.throws(()=>validate(a));
});
