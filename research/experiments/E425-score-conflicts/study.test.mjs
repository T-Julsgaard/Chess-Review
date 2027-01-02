import test from 'node:test';
import assert from 'node:assert/strict';
import {match,interval,optimal,joint} from './conflict.mjs';
const a={B:1250,R:1100,H:900,S:900,y:915,switched:true,fold:0,b:'lower'};
const z={...a,y:1110,b:'midLow',fold:2};

test('matching excludes nonopportunities and scores ties by halves',()=>{
  const rows=[a,{...a,switched:false,S:a.R},{...z,switched:false,S:z.R},{...z,H:1100}];
  const r=match(rows,['R','B','H']);
  assert.equal(r.pairs,2);assert.equal(r.left,1);assert.equal(r.right,2);
  assert.equal(r.byPair.lower,.75);
  assert.equal(r.byPair.difference,97.5);
  assert.equal(r.byPair.risk,.5);
  assert.deepEqual(r.byPerson,r.byPair);
});

test('each matched switch counts once for the second estimate',()=>{
  const rows=[a,{...z,switched:false}, {...z,switched:false},
    {...z,B:1350},{...a,B:1350,switched:false}];
  const r=match(rows,['R','B']);
  assert.equal(r.byPerson.lower,.5);assert.equal(r.byPair.lower,2/3);
  assert.equal(match([a],['R']).byPerson.lower,null);
});

test('protection spans both references, rounded ties and fold support',()=>{
  assert.equal(interval([a,z],false).floor,900);
  assert.equal(interval([a,z],true).floor,1100);
  assert.equal(interval([a,{...z,y:1080}],true).floor,1100);
  assert.equal(interval([a,{...z,y:1230}],true).floor,1250);
  assert.equal(interval([a,z],true,3).floor,1250);
  assert.equal(interval([a,{...a}],true,1,true).floor,1250);
  assert.equal(interval([a,z],true,1,true).floor,1100);
});

test('nearest rounded median can lose to its other grid neighbor',()=>{
  const rows=[901,929].map(y=>({y}));
  assert.equal(optimal(rows,{floor:900,top:950}),900);
  for(let i=0;i<60;i++){
    const set=Array.from({length:1+i%9},(_,j)=>({y:700+(i*43+j*137)%800}));
    const loss=v=>set.reduce((s,r)=>s+Math.abs(v-r.y),0);
    const v=optimal(set,{floor:900,top:1250});
    for(let k=900;k<=1250;k+=50)assert(loss(v)<=loss(k));
  }
});

test('joint bound matches exhaustive enumeration with a protected cell',()=>{
  const prior={lower:{n:2,required:130},midLow:{n:1}};
  const v=joint([[a,z],[a]],prior);
  for(const {m,upper} of v.proof){
    let best=-Infinity;
    for(let p=1100;p<=1250;p+=50)for(let q=900;q<=1250;q+=50){
      const gain=x=>Math.abs(a.B-a.y)-Math.abs(x-a.y);
      best=Math.max(best,10-Math.abs(p-z.y)+m*((gain(p)+gain(q))/2-130));
    }
    assert.equal(upper,best);
  }
});
