import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {foldFit,measure} from '../E410-pace-ranges/ranges.mjs';
import {distribution,profile,index,zeros,select,predict,checked} from './policy.mjs';
import {movement,evaluate} from './assessment.mjs';

test('sorted tails match direct scoring for every placement including ties at band boundaries',()=>{
  const values=[0,700,799,800,801,999,1000,1000,1399,1400,1799,1800,1999,2000,2400,5000];
  const d=distribution(values.map(y=>(y-1000)/100));
  const price=[2400,800,0,50,120,1000];
  for(const B of [0,775,1000,2150,4980]){
    const p=display(B),options=profile({B,candidate:[900,1100]},d);
    for(const width of [null,0,250,800]){
      const cost=(l,u)=>u-l+values.reduce((s,y)=>s+20*Math.max(0,l-y,y-u)+
        (y<l||y>u?price[index(y)]:0),0)/values.length;
      let best=Infinity;
      for(let l=Math.max(0,p-800);l<=p;l+=50)for(let u=p;u<=Math.min(l+800,5000);u+=50){
        if(width===null||u-l===width)best=Math.min(best,cost(l,u));
      }
      const {pair:[l,u],cost:v}=select(options,price,width);
      assert(Math.abs(v-cost(l,u))<1e-8);
      assert(Math.abs(v-best)<1e-8);
      if(width!==null)assert.equal(u-l,width);
    }
  }
});

test('tie ordering, out-of-range mass, zero variance and invalid inputs',()=>{
  const x={B:950,candidate:[950,950]};
  const a=profile(x,distribution([0]));
  assert.deepEqual(select(a,zeros(),100).pair,[850,950]);
  assert.deepEqual(select(a,zeros()).pair,[950,950]);
  assert.throws(()=>select(a,zeros(),51));
  assert.throws(()=>select(a,[-1,0,0,0,0,0]));
  assert.throws(()=>distribution([]));
  const b=profile(x,distribution([-100,100]));
  assert(select(b,zeros()).cost>5000);
});

test('missing clocks always use the clock-free interval',()=>{
  const r={B:1200,candidate:[1099,1380],control:[1099,1380],supported:false};
  for(const v of Object.values(predict(r,null)))assert.deepEqual(v,[1100,1400]);
  assert.throws(()=>predict({...r,control:[500,1150]},null));
});

test('new high and low misses separate from ongoing misses',()=>{
  const row=(y,a,b)=>({a:measure({B:1000,y},a),b:measure({B:1000,y},b)});
  assert.deepEqual(movement([row(900,[850,1100],[950,1200]),row(1210,[900,1250],[900,1150]),
    row(500,[900,1200],[800,1200])]),{low:1,high:1,lowDistance:50,highDistance:60});
});

test('training and every placement are invariant to held label permutation',()=>{
  const rows=Array.from({length:300},(_,i)=>{
    const y=[650,900,1200,1550,1900,2100][i%6]+i%37;
    return {i,y,B:1300,cell:i%5,fold:i%5,core:[i%7],extra:i%23?[i%7,i%13]:null};
  });
  const result=checked(rows,0,foldFit(rows,0).proof);
  assert.equal(result.predictions.length,60);
  assert(result.proof.summary.prices.some(v=>v>0));
  for(const {proposed:[l,u],matched} of result.predictions){
    assert(l<=1300&&u>=1300&&u-l<=800);
    assert.equal(u-l,matched[1]-matched[0]);
  }
});

test('new misses remain visible when coverage rises and placement benefit is required',()=>{
  const g=()=>Object.fromEntries(['below','lower','midLow','midHigh','upper','high','all','under2000'].map(b=>
    [b,{n:200,candidate:{cover:.9},changes:{coverage:{mean:.1},score:{mean:50,lower:10},
      newPossible:{count:0},resolvedPossible:{count:1},newEntire:{count:0},newMiss:{count:1}}}]));
  const x={clockFree:g(),timed:g(),matched:g()};
  assert(evaluate(x).pass);
  assert.equal(evaluate(x).warnings.length,4);
  x.matched.lower.changes.score.mean=0;
  x.timed.midLow.changes.coverage.mean=-.01;
  assert.deepEqual(evaluate(x).failures,['timed midLow more misses','lower placement']);
});
