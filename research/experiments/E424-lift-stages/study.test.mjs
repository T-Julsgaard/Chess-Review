import test from 'node:test';
import assert from 'node:assert/strict';
import {choices,tangent,split} from './stages.mjs';

const r={S:850,R:1050,median:1050,lifts:{natural:950,protected:1150}};

test('a median tie vetoes a raise, and only the history stage can be capped',()=>{
  const a=choices(r);
  assert.equal(Object.keys(a).length,9);
  assert.equal(a.voteNatural,850);
  assert.equal(a.capProtected,1050);
  assert.equal(a.voteCapProtected,850);
  const b=choices({...r,median:1051});
  assert.equal(b.voteCapProtected,1050);
  assert.equal(b.voteProtected,1150);
  const c=choices({...r,S:1050,lifts:{natural:1050,protected:1150}});
  assert.equal(Object.keys(c).length,5);
  assert.equal(c.voteProtected,1050);
});

test('one supporting game cannot change the median condition',()=>{
  for(const a of [[800,900,2400],[1050,1051,1100],[1050,1050,1100],[900,950,960]]){
    const median=a.slice().sort((x,y)=>x-y)[1];
    assert.equal(choices({...r,median}).voteProtected>r.S,a.filter(v=>v>r.R).length>=2);
  }
});

test('stage contributions use the entire band denominator',()=>{
  const v=split([{S:850,R:1050,y:1050,menu:{v:1150}},{S:1150,R:1150,y:1050,menu:{v:1250}}],'v');
  assert.equal(v.total.gain,0);
  assert.equal(v.early.gain,-50);
  assert.equal(v.back.gain,100);
  assert.equal(v.above.gain,-50);
  assert.equal(v.total.worse,1);
});

test('supporting planes bound every enumerated mixture including an interior optimum',()=>{
  const terms=[
    {w:1,ref:1000,values:[800,1300,950],y:1000},
    {w:.5,ref:1150,values:[1100,1250,1350],y:1210},
    {w:.2,ref:940,values:[940,1100,960],y:980}
  ];
  const {upper,lower}=tangent(terms,3);
  assert(upper>=lower-1e-8);
  let best=-Infinity;
  for(let i=0;i<=100;i++)for(let j=0;i+j<=100;j++){
    const v=terms.reduce((s,{ref,values:[a,b,c],w,y})=>
      s+w*(Math.abs(ref-y)-Math.abs((a*i+b*j+c*(100-i-j))/100-y)),0);
    best=Math.max(best,v);
    assert(v<=upper+1e-7);
  }
  assert(best>0&&upper-best<4);
  // Solve the first two targets exactly with a mixture of 88:67:50.
  const witness=terms.reduce((s,{ref,values:[a,b,c],w,y})=>
    s+w*(Math.abs(ref-y)-Math.abs((88*a+67*b+50*c)/205-y)),0);
  assert(Math.abs(upper-witness)<1e-8);
  assert(Math.abs(lower-witness)<1e-8);
});

test('all fixed and empty choices have exact bounds',()=>{
  assert.deepEqual(tangent([],2),{lower:0,upper:0});
  assert.deepEqual(tangent([{w:1,ref:1000,y:950,values:[1100,1200]}],2),{lower:-100,upper:-100});
  assert.throws(()=>tangent([{w:-1,ref:1000,y:950,values:[1100,1200]}],2));
});
