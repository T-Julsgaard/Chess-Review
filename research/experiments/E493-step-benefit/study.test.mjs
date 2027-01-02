import {test} from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {extract,columns,examples,step,history,nested} from './steps.mjs';

const r={B:1270,R:1220,H:1030,n:3,fraction:.3,y:1190};

test('a later positive step cannot override the first rejected step',()=>{
  let calls=0;
  const v=step(r,j=>{calls++;return [1,0,1][j];});
  assert.equal(calls,2);
  assert.equal(display(v),1150);
  assert.equal(v,r.R+(r.H-r.R)/3);
  assert.equal(step(r,()=>1),r.H);
  assert.equal(step(r,()=>-1),r.R);
  assert.equal(step({...r,n:0},()=>{throw Error('unavailable');}),r.R);
});
test('all display steps have equal weight within a player',()=>{
  const a=examples(r,'full',6);
  assert.deepEqual(a.map(t=>t.weight),[2,2,2]);
  assert.deepEqual(a.map(t=>t.target),[-.6,-2,-2]);
  assert.equal(examples({...r,y:1200},'full',1)[0].target,-2);
  assert.equal(examples({...r,y:1175},'full',1)[0].target,0);
});
test('controls omit protected evidence or all other predictors',()=>{
  assert.deepEqual(columns(r,1,'boundary'),[1125]);
  assert.equal(columns(r,1,'simple').length,9);
  assert.deepEqual(columns(r,1,'full').slice(-2),[.3,.15]);
  assert.deepEqual(columns(r,0,'full'),columns({...r,y:1800},0,'full'));
});
test('separate new and inherited reductions from an already low B',()=>{
  const rows=[{B:1000,R:900,H:800,S:800,value:850,y:1050},
    {B:1050,R:1100,H:800,S:1100,value:800,y:1050},
    {B:950,R:950,H:850,S:850,value:950,y:950}];
  assert.deepEqual(history(rows,true),{inherited:1,added:1,partial:1,full:1,newCuts:1,canceled:1});
});
function fixture(){
  const held=[],clock=[],deletions=[];
  for(let fold=0;fold<5;fold++)for(const y of [650,850,1200,1520,1960,2150,1180]){
    const timed=y!==1180;
    clock.push(timed);
    const B=y+100,H=y-50;
    const trial=i=>({rank:y+80+i,fraction:.3+i/20});
    const p=trial(0),q=trial(timed?3:0);
    held.push({B,H,y,fold,plain:p.rank,pace:q.rank,
      decision:{plain:{protected:p.fraction},pace:{protected:q.fraction}}});
    deletions.push([0,1,2,3,4].filter(k=>k!==fold).map(omitted=>
      ({omitted,plain:trial(omitted),pace:trial(omitted+(timed?3:0))})));
  }
  return {held,clock,deletions};
}
test('outer training features omit both folds and never substitute the held forecast',()=>{
  const a=fixture();
  assert.equal(extract(a,0,'plain',3).R,733);
  assert.equal(extract(a,0,'plain',0).R,730);
  a.held[0].plain=980;
  assert.equal(extract(a,0,'plain',3).R,733);
  a.deletions[0][0].omitted=2;
  assert.throws(()=>extract(a,0,'plain',3));
});
test('held labels cannot change their predictions and missing clocks fall back',()=>{
  const a=fixture(),x=nested(a);
  for(const [i,t] of a.held.entries()){
    if(!a.clock[i])assert.deepEqual(x.out.plain[i].values,x.out.pace[i].values);
    if(t.fold===3)t.y+=1;
  }
  const b=nested(a);
  assert.deepEqual(x.proof[3],b.proof[3]);
  for(const key of ['plain','pace']){
    const forecasts=z=>z.out[key].filter(t=>t.fold===3).map(t=>t.values);
    assert.deepEqual(forecasts(x),forecasts(b));
  }
});
test('interpolation stays in its intended display interval at opposing rounding edges',()=>{
  for(const R of [1175,1224.999])for(const H of [1025,1074.999]){
    const t={...r,R,H};
    for(let n=0;n<=3;n++)assert.equal(display(step(t,j=>Number(j<n))),1200-50*n);
  }
});
