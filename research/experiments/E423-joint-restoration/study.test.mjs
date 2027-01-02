import test from 'node:test';
import assert from 'node:assert/strict';
import {nested as baseline} from '../E421-underestimate-risk/nested.mjs';
import {nested} from './nested.mjs';
import {choose,saving,lift} from './lift.mjs';

const base={B:1250,H:840,plain:1100,pace:1120,y:800,x:[2,4,0],timing:Array(12).fill(.3)};

test('reward reaches each low reference only up to the recovered gap',()=>{
  assert.equal(saving(1300,1100,1400,900,1300,1,false),1);
  assert.equal(saving(1300,1100,1400,900,1300,1,true),1.75);
  assert.equal(saving(1300,1100,900,900,1300,1,true),-1);
  assert.equal(saving(1300,1100,1100,900,1300,.5,true),.75);
});
test('raw improvement remains visible when both displays are identical',()=>{
  assert.equal(saving(1210,1200,1210,1200,1210,1,false),1);
  assert.equal(saving(1210,1200,1300,1200,1210,1,true),1.5);
  assert.throws(()=>saving(1210,1200,1300,1200,1200,1,true));
});
test('ties favor the smaller adjustment including zero',()=>{
  assert.equal(choose([0,0,-1,-1]),0);
  assert.equal(choose([.1,.2,.2,.1]),.5);
  assert.throws(()=>choose([0,0,1,NaN]));
});
test('both stages can use the higher reference without accessing labels',()=>{
  const models=[0,0,0,1].map(intercept=>({intercept,mean:[0],sd:[0],beta:[0]}));
  const arm={natural:models,protected:models};
  const trained={plain:{history:arm,rank:arm}};
  const r={...base,timing:null,pace:1100};
  for(const p of [null,-1,1]){
    const decision={plain:{protected:p},pace:{protected:p}};
    const a=lift(r,decision,trained);
    assert.deepEqual(a.plain,a.pace);
    assert.equal(a.plain.protected,1250);
    assert.deepEqual(a,lift({...r,y:2000},decision,trained));
  }
});
test('held changes cannot enter the switch training set through rank or scale',()=>{
  const rows=Array.from({length:180},(_,i)=>({...base,i,fold:i%5,cell:i%5,
    x:[i%7,i%3,i%9],B:1050+i,y:[600,915,1100,1450,1900,2100][i%6]+i%10,
    timing:i%11?Array(12).fill(i%13):null,pace:i%11?1120:1100}));
  const a=nested(rows,null,3);
  const b=nested(rows.map(r=>r.fold===2?{...r,y:2200-r.y}:r),null,3);
  assert.deepEqual(a.layers[2],b.layers[2]);
  for(const [j,r] of rows.entries())if(!r.timing)assert.deepEqual(a.lifts[j].plain,a.lifts[j].pace);
  assert.deepEqual(a.evidence[2],b.evidence[2]);
  assert.deepEqual(a.compact,baseline(rows,null,3).compact);
  for(const [j,row] of rows.entries())if(!row.timing)assert.deepEqual(a.risks[j].plain,a.risks[j].pace);
  assert.deepEqual(a.proof[2],b.proof[2]);
  assert(a.proof[2].inner.every(v=>!v.used.includes(2)&&!v.used.includes(v.j)));
  assert.throws(()=>nested(rows.map(r=>r.i===1?{...r,cell:0}:r),null,3));
});
