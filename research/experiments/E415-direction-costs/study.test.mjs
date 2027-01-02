import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {choose,change,ideal,bound,metrics,band} from './direction.mjs';
import {intervals} from './paired.mjs';

test('nearest feasible display minimizes distance to the exact rating',()=>{
  for(const B of [899,925,1000,1024,1025])for(const plain of [910,1010,1035])
    for(const pace of [875,1024,1080])for(const y of [805,925,999,1024,1025,1087]){
      const r={B,y,plain,pace};
      const l=Math.min(B,plain,pace),h=Math.max(B,plain,pace);
      const values=Array.from({length:h-l+1},(_,i)=>l+i);
      const v=ideal(r,['plain','pace']);
      for(const D of [display,x=>x]){
        assert.equal(Math.abs(D(v)-y),Math.min(...values.map(t=>Math.abs(D(t)-y))));
      }
    }
});

test('one visible step prevents large losses but can still hurt',()=>{
  const r={B:1125,pace:953,y:1170};
  const v=metrics([r],'pace','step',true);
  assert.equal(v.severe,0);assert.equal(v.small,1);
  assert.equal(v.harm,50);assert.equal(v.further,1);
  assert.equal(choose(r,r.pace,'protect'),r.B);
  assert.equal(choose({...r,y:1020},r.pace,'protect'),r.pace);
});

test('protection includes raw lows, visible lows and rounded ties',()=>{
  for(const [B,y] of [[975,976],[1020,1010],[1000,980]]){
    assert.equal(choose({B,y},850,'protect'),B);
    assert.equal(choose({B,y},1100,'protect'),1100);
  }
  assert.throws(()=>choose({B:900,y:765},800,'other'));
});

test('hindsight gains can vanish on the display and the outside bound can be impossible',()=>{
  const rows=[{B:1001,plain:1010,pace:1024,y:1024}];
  const keys=['plain','pace'];
  assert.deepEqual(bound(rows,keys,false,22),{gain:23,minimumOutside:0});
  assert.deepEqual(bound(rows,keys,true,22),{gain:0,minimumOutside:null});
});

test('minimum count outside the range agrees with exhaustive player selections',()=>{
  const rows=[600,750,850,1020].map(y=>({B:1000,plain:980,pace:920,y}));
  const keys=['plain','pace'];
  for(const grid of [true,false])for(const required of [1,75,120,165,180,201,240]){
    let best=Infinity;
    for(let mask=0;mask<16;mask++){
      let total=0,k=0;
      for(const [i,r] of rows.entries()){
        const use=!!(mask&(1<<i));
        k+=Number(use);
        total+=change(r,use?r.y:ideal(r,keys),grid).gain;
      }
      if(total>=required*4)best=Math.min(best,k);
    }
    assert.equal(bound(rows,keys,grid,required).minimumOutside,best===Infinity?null:best);
  }
});

test('gross damage and directional counts remain visible when net error is unchanged',()=>{
  const rows=[{B:1000,y:1100,plain:1100},{B:1000,y:1100,plain:900}];
  const m=metrics(rows,'plain','full',true);
  assert.equal(m.gain,0);assert.equal(m.harm,50);assert.equal(m.help,50);
  assert.equal(m.better,1);assert.equal(m.worse,1);assert.equal(m.severe,1);
});

test('paired player draws preserve the band mixture and locked gross harm',()=>{
  const rows=[650,900,1100,1500,1900,2300].flatMap(y=>[1,2].map(()=>({B:y,y,plain:y,pace:y-150})));
  const ref={};
  for(const r of rows)ref[band(r.y)]={n:2};
  for(const [g,n] of [['general',12],['under2000',10],['upperAll',4]])ref[g]={n};
  for(const group of Object.values(ref)){
    group.changes={};
    for(const arm of ['plain','pace']){
      group.changes[arm]={};
      for(const rule of ['full','step'])group.changes[arm][rule]=metrics(rows,arm,rule,true);
    }
  }
  const v=intervals(rows,ref,50);
  assert.equal(v.general.pace.full.harm.lower,150);
  assert.equal(v.midHigh.pace.step.harm.upper,50);
  assert.deepEqual(v,intervals(rows,ref,50));
});
