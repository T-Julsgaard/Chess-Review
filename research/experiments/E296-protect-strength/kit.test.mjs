import test from 'node:test';
import assert from 'node:assert/strict';
import {select,schedule,validate} from './kit.mjs';

test('selection depends on order and focal outcome alone, caps full blocks',()=>{
  const games=Array.from({length:207},(_,i)=>['w','b','b'].map((color,j)=>({
    focal:i,players:[{id:i,color}],timeControl:'180+0',result:['1-0','1-0','0-1'][j]}))).flat();
  const r=select(games);
  assert.equal(r.eligible,207);assert.equal(r.chosen.length,200);
  assert(r.chosen.every(([a,b])=>a%3===0&&b===a+2));
  assert.deepEqual(select(games.map(g=>({...g,score:42,rating:1700}))),r);
  assert.equal(select(games.slice(0,57)).chosen.length,10);
  games[2].result='1/2-1/2';
  assert.equal(select(games.slice(0,3)).eligible,0);
  const a=schedule(200);assert.equal(a.length,60);
  assert.deepEqual(a,schedule(200));
  const sequences=[];
  for(const order of [0,1,2]){
    const sequence=a.filter(x=>x.order===order).flatMap(x=>x.assignments.map(y=>y.id));
    assert.equal(new Set(sequence).size,200);
    assert.equal(sequence.length,200);sequences.push(sequence.join(','));
  }
  assert.equal(new Set(sequences).size,3);
});

test('only allow complete anonymous scheduled returns once per selection',()=>{
  const ids=new Set(['abc']),seen=new Set();
  const a={A:'Ordinary',B:'Unclear',prefer:'Tie'},answers=Array(10).fill(a);
  const ok={block:'abc',answers};
  for(const invalid of [null,{},[],{...ok,block:'SYNTHETIC-DEMO'},{...ok,name:'test'},
    {...ok,answers:[]},...[{A:''},{B:'bad'},{prefer:'none'},{id:'test'}].map(x=>
      ({...ok,answers:[{...a,...x},...answers.slice(1)]}))]){
    assert(validate(invalid,ids,seen));
  }
  assert.equal(seen.size,0);
  assert.equal(validate(ok,ids,seen),null);
  assert.equal(validate(ok,ids,seen),'Duplicate block');
});
