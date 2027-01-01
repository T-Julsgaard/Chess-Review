import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

export const bands=[
  ['general','General sample'],['under2000','General below 2000'],
  ['below','Below 800',0,800],['lower','800–999',800,1000],
  ['midLow','1000–1399',1000,1400],['midHigh','1400–1799',1400,1800],
  ['upper','1800–1999',1800,2000],['high','2000–2499',2000,2500]
];
export function cuts(rows,method,scale,band){
  const [key,name,lo,hi]=band;
  const f=scale==='shown'?display:x=>x;
  const out={name,n:0,better:0,worse:0,same:0,further:0,total:0};
  for(const r of rows){
    const y=r.ratings[0];
    if(lo===undefined?(!r.general||key==='under2000'&&y>=2000):y<lo||y>=hi)continue;
    out.n++;
    const avg=n=>f(r[method].slice(0,n).reduce((a,b)=>a+b,0)/n);
    const a=avg(3),b=avg(6);
    assert([y,a,b].every(Number.isFinite));
    if(b>=a)continue;
    out.total++;
    const delta=Math.abs(b-y)-Math.abs(a-y);
    out[delta<0?'better':delta>0?'worse':'same']++;
    if(a<=f(y)){
      assert(delta>=0);
      out.further++;
    }
  }
  assert.equal(out.better+out.worse+out.same,out.total);
  return out;
}
