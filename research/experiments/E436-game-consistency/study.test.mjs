import {test} from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {floor,vector,envelope,evidence} from './limits.mjs';

test('independent raw and displayed protection including equal bins and clipping',()=>{
  for(const y of [0,24,25,26,74,75,99,125,4900,4999,5000]){
    for(const v of [-10,0,12.5,24,25,45,50,73,74,75,121,125,4998,5000,5100]){
      const allowed=x=>x>=0&&(v>y||x>=v)&&
        ((display(v)>y&&display(v)!==display(y))||display(x)>=display(v));
      const f=floor(v,y);
      assert(allowed(f)&&!allowed(f-0.01));
    }
  }
});
test('unbounded monotone agreement handles strict domination',()=>{
  const b=envelope([2,4],[{x:[1,3],floor:50},{x:[2,4],floor:25}]);
  assert.equal(b.monotone.any,50);assert.equal(b.free.any,25);
  assert(Math.abs(b.free[1]-49)<1e-6);
});
test('directed distance measures witness excess over query, not reverse',()=>{
  const b=envelope([5,2],[{x:[1,3],floor:100}]);
  assert(Math.abs(b.monotone[2]-98)<1e-6);
  assert(Math.abs(b.free[2]-92)<1e-6);
  assert.equal(b.monotone.any,0);
});
test('check envelope against exhaustive stable assignments on a chain',()=>{
  for(const mode of ['free','monotone'])for(const k of [1,2,4,8]){
    const z=[{x:[0],floor:5},{x:[1],floor:0},{x:[2],floor:2}];
    const valid=(u,v)=>Math.abs(u-v)<=k&&(mode==='free'||u<=v);
    const triples=[];
    for(let i=5;i<=8;i++)for(let j=0;j<=8;j++)for(let h=2;h<=8;h++){
      if(valid(i,j)&&valid(j,h))triples.push([i,j,h]);
    }
    for(let i=0;i<3;i++)assert(Math.abs(envelope([i],z)[mode][k]-Math.min(...triples.map(t=>t[i])))<1e-6);
  }
});
test('chronology distinguishes permutations and sorting leaves originals intact',()=>{
  const a={B:900,H:800,plain:900,pace:850,game:[900,700,1100]};
  const b={...a,game:[1100,700,900]};
  assert.deepEqual(vector(a,'sorted'),vector(b,'sorted'));
  assert.notDeepEqual(vector(a,'ordered'),vector(b,'ordered'));
  assert.deepEqual(a.game,[900,700,1100]);
  const e=evidence({...a,y:975},'pace',true);
  assert.equal(e.votes,2);assert.equal(e.low,2);assert(e.further);
  assert.equal(evidence({...a,y:100},'pace',true).votes,e.votes);
});
test('round the pair mean once, and use strict opposition to the cut',()=>{
  const r={game:[924,925,900],B:2749/3,y:900,pace:900};
  assert.equal(evidence(r,'pace',true).votes,0);
  assert.equal(evidence(r,'pace',false).votes,3);
  assert.equal(evidence(r,'pace',true).low,2);
})
