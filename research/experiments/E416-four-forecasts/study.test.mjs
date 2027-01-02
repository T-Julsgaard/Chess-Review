import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {agree,sets,maximum,boundary,constraints} from './limits.mjs';

const r=(B,H,plain,pace,y)=>({B,H,plain,pace,y});

test('direction is strict and a dissenting timing forecast prevents the change',()=>{
  const a=r(900,600,700,1100,650);
  assert.equal(agree(a,sets.plain),600);
  assert.equal(agree(a,sets.pace),900);
  assert.equal(agree({...a,pace:900},sets.pace),900);
  assert.equal(agree(r(900,1100,1200,1000,700),sets.pace),1100);
  assert.equal(agree({...a,pace:700,y:1600},sets.pace),600);
});

test('equal inputs force a common score and protection counts people including ties',()=>{
  const a=r(1000,800,850,900,1000),b={...a,y:800};
  const records=constraints([a,b,a],[b],sets.pace,true);
  assert.deepEqual(records[0].floors,[1000,1000]);
  assert.equal(maximum(records,1),0);
  assert.equal(boundary(records,100).minimum,2);
  assert.equal(boundary(records,201).minimum,null);
});

test('incomparability can change the protection floor even at the same numerical range',()=>{
  const a=r(1000,750,850,975,1000),b=r(1000,800,850,825,800);
  const old=constraints([a,b],[b],sets.plain,true),extra=constraints([a,b],[b],sets.pace,true);
  assert.equal(old[0].lo,extra[0].lo);
  assert.equal(old[0].hi,extra[0].hi);
  assert.equal(maximum(old,0),0);
  assert.equal(maximum(extra,0),200);
});

test('raw and display floors use their own exact equality conditions',()=>{
  const a=r(1026,801,866,990,1040),b=r(1049,830,890,1000,751);
  assert.equal(maximum(constraints([a,b],[b],sets.plain,false),0),23);
  assert.equal(maximum(constraints([a,b],[b],sets.plain,true),0),200);
});

test('all monotone bounded policies respect the relaxed gain ceiling and minimum violations',()=>{
  const rows=[r(950,850,900,950,960),r(1000,850,950,900,855),
    r(1000,900,950,1000,950),r(1000,850,950,900,1040),r(950,900,900,950,880)];
  for(const keys of Object.values(sets))for(const grid of [true,false]){
    const D=grid?display:x=>x;
    const queries=[rows[1],rows[2],rows[4]],records=constraints(rows,queries,keys,grid);
    const outputs=[],gains=[];
    function enumerate(i){
      if(i===rows.length){
        const errors=rows.filter((a,j)=>D(a.B)<=a.y&&D(outputs[j])<D(a.B)).length;
        const gain=queries.reduce((s,a)=>s+Math.abs(D(a.B)-a.y)-Math.abs(D(outputs[rows.indexOf(a)])-a.y),0)/queries.length;
        assert(gain<=maximum(records,errors)+1e-10);
        gains.push({gain,errors});
        return;
      }
      const a=rows[i],scores=keys.map(k=>a[k]);
      for(let v=Math.min(...scores);v<=Math.max(...scores);v+=50){
        const conflict=rows.slice(0,i).some((b,j)=>
          (keys.every(k=>a[k]<=b[k])&&v>outputs[j])||(keys.every(k=>a[k]>=b[k])&&v<outputs[j]));
        if(!conflict){outputs[i]=v;enumerate(i+1);}
      }
    }
    enumerate(0);
    assert(gains.length>1);
    for(const required of [1,20,40,60,80,100]){
      const v=boundary(records,required);
      for(const actual of gains)if(actual.gain>=required)assert(v.minimum!==null&&actual.errors>=v.minimum);
    }
  }
});
