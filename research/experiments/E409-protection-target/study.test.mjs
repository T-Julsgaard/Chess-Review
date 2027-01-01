import test from 'node:test';
import assert from 'node:assert/strict';
import {fitFold} from '../E404-pace-risk/risk.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {protect,linear,fitted,adjust,action} from './target.mjs';
import {blockers,maximum} from './dominance.mjs';

test('protection includes rounding ties on either side of the raw estimate',()=>{
  for(const B of [975,1000,1024,1025])for(let y=900;y<=1100;y++){
    assert.equal(protect({B,y}),B<=y||display(B)<=y||display(B)===display(y));
  }
  assert(protect({B:1024,y:975}));
  assert(!protect({B:1025,y:1024}));
});

test('linear warnings preserve distinctions hidden by clipping',()=>{
  const model={intercept:0,beta:[1],mean:[0],sd:[1]};
  for(const v of [-2,0,.5,1.1])assert.equal(linear(model,[v]),v);
});

test('both 5% boundaries, floor and missing inputs',()=>{
  const r={i:0,B:950,H:800,y:800,direct:.05,full:.05};
  assert.equal(adjust(r),800);
  assert.equal(adjust({...r,full:.051}),900);
  assert.equal(adjust({...r,full:.051,H:925}),925);
  assert.equal(adjust({...r,direct:.051}),950);
  const a=action([r,{...r,i:1}],[r],true);
  assert.equal(a.groups.lower.cuts,1);
  assert.equal(a.groups.lower.gain,75);
  assert.equal(a.groups.lower.required,75);
});

const people=[[1010,1,1,3,0],[800,1,1,1,0],[880,2,0,2,0],
  [1020,2,2,0,1],[820,3,2,0,0],[945,0,0,0,1]]
  .map(([y,direct,full,plain,fold],i)=>({i,y,direct,full,plain,fold,B:990,H:840}));

test('ties force cuts, incomparable risks and independent strata can avoid them',()=>{
  const k=['direct','full'];
  assert.deepEqual(blockers(people,k).map(r=>r.blocked),[1,1,0,2,2,0]);
  assert.equal(blockers(people,[...k,'plain'])[1].blocked,0);
  assert.equal(blockers(people,k,r=>r.fold)[4].blocked,1);
});

test('exact simultaneous safe frontier and lower bounds against exhaustive selections',()=>{
  for(const keys of [['direct'],['direct','full'],['direct','full','plain']]){
    for(const level of [()=>0,r=>r.fold])for(const grid of [true,false]){
      const project=grid?display:x=>x;
      const rows=blockers(people,keys,level);
      const feasible=[];
      for(let mask=0;mask<2**people.length;mask++){
        const chosen=people.filter(r=>mask&(1<<r.i));
        const invalid=chosen.some(a=>people.some(b=>!chosen.includes(b)&&level(a)===level(b)
          &&keys.every(k=>b[k]<=a[k])));
        if(invalid)continue;
        let gain=0;
        for(const r of chosen.filter(r=>!protect(r))){
          const loss=x=>Math.abs(project(x)-r.y);
          const oracle=loss(r.B)-loss(Math.max(r.y,r.H));
          let best=-Infinity;
          for(let q=r.H;q<r.B;q++)if(display(q)<display(r.B))best=Math.max(best,loss(r.B)-loss(q));
          assert.equal(oracle,best);
          gain+=oracle;
        }
        feasible.push({gain,cost:chosen.filter(protect).length});
      }
      const n=rows.length;
      for(const required of [0,10,20,40,60,100]){
        const v=maximum(rows,grid,{n,required});
        assert.equal(v.safe,Math.max(...feasible.filter(r=>r.cost===0).map(r=>r.gain))/n);
        const possible=feasible.filter(r=>r.gain>0&&r.gain>=required*n);
        if(possible.length)assert(v.minimum!==null&&v.minimum<=Math.min(...possible.map(r=>r.cost)));
        else assert.equal(v.minimum,null);
      }
    }
  }
});

test('changing a held rating and its outcome leaves all three forecasts unchanged',()=>{
  const rows=people.map(r=>({...r,cell:r.fold,delta:r.y>950?100:-100,
    x:Array.from({length:202},(_,j)=>j%2?r.i:j)}));
  const reference=fitFold(rows,1).proof;
  function warnings(list){
    return fitted(list,1,reference).predictions.map(r=>[r.full,r.direct,r.plain]);
  }
  assert.deepEqual(warnings(rows),warnings(rows.map(r=>r.i===3?{...r,y:820,delta:-100}:r)));
});
