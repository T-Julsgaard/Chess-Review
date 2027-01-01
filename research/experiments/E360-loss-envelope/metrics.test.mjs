import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projector,compare,report} from './metrics.mjs';
import {estimate} from '../E282-rating-models/moves.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

const step=(cut,a,b)=>({name:'second',cut,left:{value:a},right:{value:b}});
const model=(...trees)=>({source:'rich',names:['second','context'],impute:{},initial:1200,trees});
const point=(second,context=0)=>({second,context});

test('each split belongs to its left side including a singleton zero',()=>{
  const project=projector(model(step(0,-100,0),step(.5,0,-200)));
  assert.equal(project.intervals,3);
  assert.deepEqual(project(point(0)),{upper:1200,midpoint:1150});
  assert.deepEqual(project(point(Number.MIN_VALUE)),{upper:1200,midpoint:1150});
  assert.equal(project(point(.5)).upper,1200);
  assert.equal(project(point(.5+Number.EPSILON)).upper,1000);
  assert.equal(project(point(1)).upper,1000);
  assert.throws(()=>project(point(-1)));
  assert.throws(()=>project(point(NaN)));
});

test('projects the complete ensemble before taking a maximum',()=>{
  const project=projector(model(step(.25,0,100),step(.25,100,0)));
  for(const z of [0,.25,.5,1])assert.deepEqual(project(point(z)),{upper:1300,midpoint:1300});
});

test('matches dense enumeration in both contexts for every grid point',()=>{
  const tree=model({name:'context',cut:0,left:step(.25,-100,20),right:step(.5,0,-40)},
    step(.375,-40,30),step(.75,5,-10));
  const project=projector(tree);
  for(const c of [-1,1]){
    const x=Array.from({length:65},(_,i)=>point(i/64,c));
    const a=x.map(rich=>estimate(tree,{rich}));
    let last=Infinity,mid=Infinity;
    for(const [i,r] of x.entries()){
      const {upper,midpoint}=project(r);
      assert(upper>=a[i]&&upper<=last&&midpoint<=mid);
      assert.equal(upper,Math.max(...a.slice(i)));
      assert.equal(midpoint,(upper+Math.min(...a.slice(0,i+1)))/2);
      last=upper;mid=midpoint;
    }
  }
});

const value=(direct,upper)=>({direct,upper,midpoint:direct,shipped:1000});
const row=(before,after,w=1)=>({n:20,y:1020,band:'midLow',w,before,after});

test('count newly introduced drops as well as removed and hidden ones',()=>{
  const rows=[row(value(1000,1000),value(900,1000)),row(value(1020,1200),value(1100,1100)),
    row(value(950,950),value(940,960)),row(value(1120,1200))];
  const raw=compare(rows,'upper',x=>x,true),shown=compare(rows,'upper',display,true);
  assert.equal(raw.response.old.n,2);
  assert.equal(raw.response.repaired.n,2);
  assert.equal(raw.response.introduced.n,1);
  assert.equal(raw.response.newSevere.n,1);
  assert.equal(shown.response.old.n,1);
  assert.equal(shown.response.down.n,1);
  assert.equal(raw.strength.wrongRaise.n,2);
  assert.equal(raw.strength.down.n,0);
  assert.equal(report(rows).pass,false);
});

test('strength counts games without changes and preserves design weights',()=>{
  const r=row(value(1200,1300),value(1300,1300),2);
  const a={...row(value(900,900)),y:750,band:'below'};
  const g=report([a,r]).groups.under2000;
  assert.equal(g.n,2);assert.equal(g.eligible,1);
  assert.equal(g.raw.upper.strength.up.rate,2/3);
  assert.equal(g.raw.upper.response.tied.rate,1);
  assert.throws(()=>report([row(value(1000,900))]));
});
