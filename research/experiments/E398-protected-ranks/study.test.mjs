import assert from 'node:assert/strict';
import test from 'node:test';
import {guard,entry,proposal,frontier} from './ranks.mjs';

const make=(gap,y=1100,S=1000,B=850)=>entry({S,B:[B,B,B],H:S-gap,y,start:y});
const goals=g=>Object.fromEntries(['below','lower'].map(k=>[k,{n:1,grid:{required:g},raw:{required:g}}]));
test('ties to rounded account matter and missing history never causes a cut',()=>{
  assert.equal(make(40,975).protected,true);
  assert.equal(make(40,974).protected,false);
  assert.equal(make(40,1200,1000,977).p,null);
  assert.equal(proposal(1000,[900,840],910),null);
  assert.equal(proposal(1000,[900,840,910],NaN),null);
});
test('fast leave-one-player-out equals literal exclusion for all scores and ties',()=>{
  const rows=Array.from({length:47},(_,i)=>entry({S:1000,B:[880,815+i%7,800+i],
    y:i%3===0?1020:900,H:800+i%5,start:900}));
  for(const method of ['history','direct','maximum']){
    const apply=guard(rows,method);
    for(const held of rows){
      const reference=rows.filter(r=>r!==held&&r.protected);
      assert.equal(apply(held).act,reference.every(r=>held.p[method]>r.p[method]));
    }
    assert(rows.filter(r=>r.protected&&apply(r).act).length<=1);
  }
  assert.throws(()=>guard([rows[0],rows[0]],'history'));
});
test('a unique highest protected case can be the only accepted person',()=>{
  const r=[make(100),make(99),make(70,850)],apply=guard(r,'history');
  assert.deepEqual(r.map(x=>apply(x).act),[true,false,false]);
  assert(!guard(r.slice(0,1),'history')(r[0]).act);
  assert(!apply(make(100,825)).act);
  assert(apply(make(101,825)).act);
  assert(!guard([],'direct')(r[0]).act);
});
test('frontier admits ties together, with half pair credit and both beginner targets',()=>{
  const r=[make(20,750),make(10,850),make(10)];
  const f=frontier(r,'history',goals(100));
  assert.equal(f.minimum,1);
  assert.equal(f.concordance,.75);
  assert.equal(f.series.below.grid.safeBest,150);
  assert.equal(f.series.lower.grid.safeBest,0);
  assert.deepEqual(f,frontier(r.reverse(),'history',goals(100)));
  assert.equal(frontier(r,'history',goals(151)).minimum,null);
});
test('highest protected score and crossing the target are distinct risks',()=>{
  const r=[make(1),make(2),make(100,940,1000,700)],apply=guard(r,'history');
  const held=apply(r[2]);
  assert(held.act&&!held.protected);
  assert(Math.abs(held.cap-held.y)>Math.abs(held.S-held.y));
  assert.equal(frontier(r,'history',goals(10)).concordance,1);
  assert.equal(frontier([r[2]],'history',goals(10)).concordance,null);
});
