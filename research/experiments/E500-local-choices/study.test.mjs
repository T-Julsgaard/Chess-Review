import test from 'node:test';
import assert from 'node:assert/strict';
import {training,nearest,fullSort,forecast} from './local.mjs';

const q={B:1250,R:1200,H:1050,n:3,fraction:.4,fold:4,i:2000,y:800};
const source=Array.from({length:500},(_,i)=>({R:500+i*113%1521,H:420+i*47%1600,
  B:750+i*41%1250,i,y:[650,810,1200,1520,1960,2150][i%6],clock:i%7!==0,fold:i%5}));
const table=training(source,4);
test('fit excludes missing clocks and every member of held fold including query',()=>{
  assert(table.length>128);
  assert(table.every(t=>t.clock&&t.fold!==4));
  const sum=table.reduce((s,t)=>s+t.weight,0);
  assert(Math.abs(sum-table.length)<1e-8);
  assert.throws(()=>nearest(table,q,false,501));
});
test('bounded search equals full sort in the interior, both tails and small neighborhoods',()=>{
  for(const R of [100,930,1200,3050])for(const n of [1,8,128,table.length])for(const rank of [true,false]){
    assert.deepEqual(nearest(table,{...q,R},rank,n),fullSort(table,{...q,R},rank,n));
  }
});
test('equal distances use input ordinal and ignore labels',()=>{
  const ties=[6,1,3].map(i=>({...q,i,fold:1,y:i*300}));
  const neighbors=nearest(ties,q,false,2);
  assert.deepEqual(neighbors.map(z=>z.t.i),[1,3]);
  assert.deepEqual(nearest(ties,{...q,y:2500},false,2),neighbors);
});
test('a nearer rank can lose on the three forecast coordinates',()=>{
  const rows=[{...q,R:1199,i:1,fold:1},{...q,B:1700,i:2,fold:1}];
  assert.equal(nearest(rows,q,false,1)[0].t.i,1);
  assert.equal(nearest(rows,q,true,1)[0].t.i,2);
});
test('score the query action set against training targets on both sides',()=>{
  const set=y=>[{t:{y,weight:1}}];
  assert.equal(forecast(q,set(1350),'local'),1250);
  assert.equal(forecast(q,set(1050),'local'),1050);
  assert.equal(forecast(q,set(1200),'local'),1200);
  assert.equal(forecast({...q,y:1300},set(1050),'local'),1050);
  const tie=[...set(1150),...set(1250)];
  assert.equal(forecast(q,tie,'neutral'),1200);
});
test('cost, unit and neutral controls react to the same neighboring outcomes',()=>{
  const a=[{t:{y:1150,weight:1.5}},{t:{y:1250,weight:1}}];
  assert.equal(forecast(q,a,'neutral'),1150);
  assert.equal(forecast(q,a,'local'),1200);
  a[0].t.weight=4;
  assert.equal(forecast(q,a,'local'),1150);
  assert.equal(forecast(q,a,'unit'),1200);
});
