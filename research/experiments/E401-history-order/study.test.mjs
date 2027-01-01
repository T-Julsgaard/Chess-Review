import test from 'node:test';
import assert from 'node:assert/strict';
import {exchange,contribution} from '../E386-order-scale/order.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {aucKernel,contrast,sequence,optimum,certify} from './order.mjs';

const row=(B,H,y)=>({B,H,y});
test('ties across both samples earn half credit with repeated players',()=>{
  const a=[row(10,4,700),row(30,8,710)],b=[row(10,10,1100),row(20,8,1200)];
  const auc=aucKernel(a.concat(b),'B',2);
  assert.equal(auc([2,0,1,1]),.75);
  assert.equal(auc([0,2,2,0]),0);
  const c=contrast(a,b,100);
  assert.equal(c.base,.375);assert.equal(c.history,.875);
  assert.deepEqual(contrast(a,b,100),c);
});
test('exactly ordered identical forecasts give a zero paired interval',()=>{
  const a=[row(1,1,500),row(2,2,650)],b=[row(2,2,1200),row(3,3,1210)];
  const c=contrast(a,b,100);
  assert.deepEqual([c.delta,c.lower,c.upper],[0,0,0]);
});
test('exchange before rounding retains each multiset and attributes a pure scale change',()=>{
  const z=exchange([20,22,10],[40,44,20],[0,0,0]);
  assert.deepEqual(z.O,z.C);assert.deepEqual(z.S,z.R);
  assert.equal(contribution(z,70,0).order,0);
  assert.deepEqual(z.O.map(display),[0,0,0]);
});

function enumerate(rows,cap,penalty,steps){
  const ranks=[...new Set(rows.map(r=>r.H))].sort((a,b)=>a-b);
  let best=-Infinity;
  function walk(v){
    if(v.length<ranks.length){
      for(let j=v.at(-1)??0;j<steps;j++)walk([...v,j]);
      return;
    }
    let g=0,c=0;
    for(const {B,H,y} of rows){
      const f=50*v[ranks.indexOf(H)],old=display(B),pred=cap?Math.min(f,old):f;
      if(y<800)g+=Math.abs(old-y)-Math.abs(pred-y);
      if(pred<old&&old<=y)c++;
    }
    best=Math.max(best,g-(c?c*penalty:0));
  }
  walk([]);
  return best;
}
test('both dynamic programs match enumeration with ties, nonparticipants and steep penalties',()=>{
  for(let seed=0;seed<8;seed++){
    const rows=[row(150,101,105),row(49,92,60),row(122,63,52),
      row(151,101,1100),row(seed*19,63,seed+65),row(111,seed,65)];
    for(const cap of [false,true]){
      const table=sequence(rows,cap,['below'],5);
      assert.equal(table.levels,4);
      for(const p of [0,1,2,32,65536,Infinity])
        assert.equal(optimum(table,p),enumerate(rows,cap,p,5));
    }
  }
});
test('a tied protected intermediate can block all beginner savings',()=>{
  const rows=[row(1250,700,1250),row(1200,700,700)];
  for(const cap of [false,true]){
    const x=certify(rows,cap,['below']);
    assert.equal(x.free,500);assert.equal(x.required,250);
    assert.equal(x.protectedGain,cap?0:-50);assert.equal(x.minimum,1);
  }
});
test('replacement can raise a low score while a cap keeps it fixed',()=>{
  const rows=[row(500,700,700)];
  assert.equal(optimum(sequence(rows,true,['below'])),0);
  assert.equal(optimum(sequence(rows,false,['below'])),200);
});
test('a zero-cost monotone correction can meet the target when the ranking permits it',()=>{
  const x=certify([row(1300,950,1300),row(1250,600,620)],true,['below']);
  assert(x.protectedGain>=x.required);assert.equal(x.minimum,0);
});
