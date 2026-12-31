import test from 'node:test';
import assert from 'node:assert/strict';
import {draw,roleFor,validate,quota} from './panel.mjs';
import {months} from './source.mjs';

const triplet=(i,stratum='midLow',role='cal',sample='general')=>
  [1,2,3].map(at=>({focal:i,role,sample,stratum,at,
    players:[{id:i,rating:1100},{id:i+'-'+at}]}));

test('June is split before sampling, August never enters development',()=>{
  const keys=(m,n)=>Array.from({length:n},(_,i)=>roleFor(m,i,'general'));
  assert.equal(keys(months[0],quota(months[0]).general).filter(k=>k==='fit').length,10000);
  assert.equal(keys(months[0],9000).filter(k=>k==='cal').length,4000);
  assert(keys(months[1],16000).every(r=>r==='test'));
  assert.equal(roleFor(months[0],8,'below'),'fit');
  assert.equal(roleFor(months[1],0,'below'),'test');
  assert.throws(()=>quota('2026-07'));
});
test('whole histories, independent quotas and true sampling weights',()=>{
  const rows=Array.from({length:1500},(_,i)=>triplet(i)).flat();
  rows.push(...triplet(1600,'lower'),...triplet(1601,'below'),...triplet(1602,'below','test','below'));
  const {selected,picked,strata}=draw(rows,'cal');
  assert.equal(strata.midLow,1500);assert.equal(picked.midLow,750);
  assert.equal(selected.length,752*3);
  assert.equal(selected.reduce((n,g)=>n+g.weight,0),1502*3);
  assert.equal(new Set(selected.map(g=>g.focal)).size,752);
  assert.equal(selected.filter(g=>g.weight===1).length,6);
  assert.deepEqual(draw(rows,'test').selected.map(g=>g.weight),[0,0,0]);
  assert.throws(()=>draw(triplet(1,'lower','test','lower'),'test'));
  const fit=rows.map(g=>({...g,role:'fit'}));
  assert.equal(draw(fit,'fit').selected.length,1503*3);
  assert(draw(fit,'fit').selected.every(g=>g.weight===1));
  assert.equal(draw(rows.map(g=>({...g,role:'test'})),'test').selected.length,1253*3);
});

test('reject incomplete, unordered and repeated opponents',()=>{
  const a=triplet(1);validate(a);
  assert.throws(()=>validate(a.slice(1)));
  a[1].at=1;assert.throws(()=>validate(a));
  a[1].at=2;a[1].players=a[0].players;assert.throws(()=>validate(a));
});
