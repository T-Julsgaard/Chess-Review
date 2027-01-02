import test from 'node:test';
import assert from 'node:assert/strict';
import {solve,minimum,guaranteed,audit} from './budget.mjs';

test('joint requirement can cost more than either single-scale minimum',()=>{
  const items=[{j:0,grid:6,raw:2},{j:1,grid:2,raw:6}];
  const result=solve(items,{grid:5,raw:5},true,false);
  assert.deepEqual(result.individual,{grid:1,raw:1});
  assert.equal(result.joint,2);
});

test('allow free actions with opposite signs, never reuse them',()=>{
  const list=[{j:0,grid:-1,raw:10,cost:0},{j:1,grid:6,raw:-1,cost:1}];
  assert.equal(minimum(list,{grid:5,raw:9}).cost,1);
  assert.equal(minimum(list,{grid:4,raw:10}),null);
  assert.equal(minimum([],{grid:0,raw:0}).cost,0);
});

test('compare every joint objective to exhaustive subsets on mixed signed outcomes',()=>{
  let seed=435;
  const draw=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
  for(let trial=0;trial<125;trial++){
    const items=Array.from({length:draw(10)},(_,j)=>({j,grid:draw(21)-10,
      raw:(draw(31)-15)/2,forbidden:draw(4)===1}));
    const need={grid:draw(20)-6,raw:draw(20)-6};
    for(const beginner of [false,true])for(const protect of [true,false]){
      let joint=Infinity,grid=Infinity,raw=Infinity;
      for(let bits=0;bits<2**items.length;bits++){
        const kept=items.filter((r,i)=>bits&(1<<i));
        if(protect&&kept.some(r=>r.forbidden))continue;
        const cost=beginner?kept.filter(r=>r.grid>0).length:items.length-kept.length;
        const hit=k=>kept.reduce((s,r)=>s+r[k],0)>=need[k];
        if(hit('grid'))grid=Math.min(cost,grid);
        if(hit('raw'))raw=Math.min(cost,raw);
        if(hit('grid')&&hit('raw'))joint=Math.min(joint,cost);
      }
      const opt=solve(items,need,beginner,protect);
      assert.equal(opt.individual.grid??Infinity,grid);
      assert.equal(opt.individual.raw??Infinity,raw);
      assert.equal(opt.joint??Infinity,joint);
    }
  }
});

test('worst vetoes can differ across scales, targets may already fail',()=>{
  const rows=[{grid:10,raw:1},{grid:4,raw:12},{grid:9,raw:2}];
  assert.equal(guaranteed(rows,{grid:18,raw:15}),1);
  assert.equal(guaranteed(rows,{grid:20,raw:11}),0);
  assert.equal(guaranteed(rows,{grid:23,raw:15}),3);
  assert.equal(guaranteed(rows,{grid:20,raw:-1}),null);
});

test('a rounded tie and a low raw estimate produce one mandatory veto',()=>{
  const example={B:1200,H:900,y:1100,pace:1098,exposure:true,material:false,
    decision:{pace:{protected:1}}};
  const v=audit([{...example,j:0},{...example,j:1,y:910}],'pace',{grid:0,raw:0},'middle');
  assert.equal(v.forbidden,1);
  assert.equal(v.protected.joint,1);
  assert.equal(v.controls.exposure.forbidden,1);
  assert.equal(v.controls.both.veto,2);
  assert.equal(v.controls.material.metrics.grid.further,0);
});
