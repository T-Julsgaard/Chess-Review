import test from 'node:test';
import assert from 'node:assert/strict';
import {project,paired,summary,report} from './drift.mjs';
function row(labels,B,H,sample='general'){
  return {labels,B,H,sample,start:labels[0],y:labels[2],S:1300};
}
test('mean precedes display and game labels are never rounded',()=>{
  const r=project(row([795,810,801],[824,824,830],843),true);
  assert.equal(r.B,850);
  assert.equal(r.y,801);
  assert.equal(summary([r]).B.best,40);
  assert(r.cross);
});
test('opposite directions, ties and low estimates agree with enumerating every target',()=>{
  const labels=[100,108,104];
  for(let B=98;B<=110;B++)for(let H=98;H<=110;H++){
    const r=project(row(labels,[B,B,B],H),false);
    const p=paired(r),ys=Array.from({length:17},(_,i)=>100+i/2);
    const gains=ys.map(y=>Math.abs(B-y)-Math.abs(H-y));
    assert.equal(p.low,Math.min(...gains));assert.equal(p.high,Math.max(...gains));
    assert.equal(p.worse,gains.every(x=>x<0));
    assert.equal(p.alwaysFurther,ys.every(y=>B<=y&&H<B));
  }
});
test('a different ideal target for each score would miss the paired uncertainty',()=>{
  const g=summary([project(row([800,900,850],[810,810,810],890),false)]);
  assert.equal(g.B.best+g.H.best,0);
  assert.deepEqual(g.gain,{low:-80,high:80,first:-80,third:0});
});
test('stable includes the half-step and crossing uses the middle game',()=>{
  const data=[row([810,785,800],[1100,1100,1100],1110),row([799,825,805],[900,900,900],810),
    row([799,799,799],[900,900,900],810,'below')];
  const g=report(data).grid;
  assert.equal(g.first.below.all.n,1);assert.equal(g.third.lower.all.n,2);
  assert.equal(g.total.all.cross,2);assert.equal(g.total.stable.n,1);
  assert.equal(g.total.all.B.over300,1);assert.equal(g.total.all.B.persistent,0);
  assert.equal(g.targeted.below.all.n,1);
  assert.deepEqual(g.targeted.lower.all,{n:0});
});
test('bad alignment is refused',()=>{
  const a=row([799,820,830],[820,840,850],810);
  assert.throws(()=>project({...a,start:830},false));
  assert.throws(()=>project({...a,y:799},false));
  assert.throws(()=>project({...a,B:[840,850]},true));
});
