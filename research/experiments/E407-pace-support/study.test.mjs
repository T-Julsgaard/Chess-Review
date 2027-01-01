import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {protect,choices,admit} from './support.mjs';

const r=(i,y,pace,B=1200,H=950)=>({i,B,H,y,pace,fold:2,cell:'a'});
test('rounded-account protection subsumes both individual comparisons',()=>{
  for(let B=960;B<=1040;B+=.5)for(let y=940;y<=1060;y++)
    assert.equal(protect({B,y}),display(B)<=display(y));
  assert(protect(r(0,1175,.3)));
  assert(!protect(r(0,1174,.3)));
});
test('tied risks cannot be broken and the current label does not enter the held decision',()=>{
  const a=r(0,740,.2),b=r(1,1200,.2),c=r(2,1180,.5);
  assert(!admit(a,[b,c],'pace',1));
  assert(admit(a,[c],'pace',1));
  assert(!admit(a,[],'pace',1));
  const result=choices([a,b,c],'pace').output;
  assert.equal(result.get(0).ideal,1200);
  assert.equal(result.get(1).full1,950);
  b.y=700;
  assert.equal(choices([a,b,c],'pace').output.get(1).full1,950);
});
test('singleton and no-protection cases have hindsight support only',()=>{
  const a=r(0,750,.1),b=r(1,840,.2);
  assert.equal(choices([a],'pace').output.get(0).peers1,1200);
  const c=choices([a,b],'pace').output.get(0);
  assert.equal(c.peers1,950);assert.equal(c.reference1,1200);assert.equal(c.full1,1200);
});
test('twenty other people are needed for the larger reference screen',()=>{
  const a=r(0,780,0);
  const peers=Array.from({length:20},(_,i)=>r(i+1,1250,.3));
  assert(!admit(a,peers.slice(1),'pace',20));assert(admit(a,peers,'pace',20));
});
test('a joint optimum matches exhaustive shorter prefixes and visible levels',()=>{
  const rows=[r(0,890,.1),r(1,973,.2),r(2,1174,.3),r(3,1190,.4),r(4,700,.5)];
  const got=choices(rows,'pace').output;
  const err=(v,y)=>Math.abs(v-y);
  for(const grid of [true,false]){
    const f=grid?display:x=>x;
    const gain=(x,v)=>err(f(x.B),x.y)-err(f(v),x.y);
    const total=rows.reduce((s,x)=>s+gain(x,got.get(x.i).ideal),0);
    let best=0;
    for(let n=1;n<=rows.length;n++){
      const part=rows.slice(0,n);
      if(part.some(protect))continue;
      let v=0;
      for(const x of part){
        let max=-Infinity;
        for(let t=x.H;t<x.B;t++)if(display(t)<display(x.B))max=Math.max(max,gain(x,t));
        v+=max;
      }
      best=Math.max(best,v);
    }
    assert.equal(best,total);
  }
});
