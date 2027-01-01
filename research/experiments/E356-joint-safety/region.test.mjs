import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fold} from '../E344-persistent-errors/cells.mjs';
import {candidate,dominates,regions,bound,evaluate,verifyParents} from './region.mjs';

test('distinct parent inventories exclude sibling fits and reject mismatches',()=>{
  const common={features:'a'.repeat(64),prior:'b'.repeat(64)};
  const history={...common,residual:'c'.repeat(64)};
  const all={...history,historyFit:'d'.repeat(64),riskFit:'e'.repeat(64)};
  const check=(h,r)=>verifyParents(all,h,r,'features','prior','residual');
  check(history,common);
  assert.throws(()=>check({...history,riskFit:all.riskFit},common));
  assert.throws(()=>check(common,common));
  assert.throws(()=>check(history,{...common,features:all.prior}));
  assert.throws(()=>check(history,history));
});

const row=(x={})=>({B:1200,H:975,P:1000,shipped:1300,danger:.4,gain:.5,y:800,weight:1,...x});

test('both estimates must be visibly lower with positive expected benefit',()=>{
  assert.equal(candidate(row({H:1175})),null);
  assert.equal(candidate(row({P:1175})),null);
  assert.equal(candidate(row({gain:0})),null);
  assert.deepEqual(candidate(row()),{next:1000,axes:[-.4,200,.5]});
  assert.deepEqual(candidate(row({y:2200,weight:9})),candidate(row()));
  assert.throws(()=>candidate(row({danger:NaN})));
});

test('grid ties at the starting estimate veto even a raw overestimate',()=>{
  const rows=[row(),row({y:1175}),row({danger:.1}),row({P:925}),row({gain:.51})];
  assert.deepEqual(regions(rows,1).apparent,[1200,1200,1000,1200,1200]);
  assert.deepEqual(regions(rows,2).apparent,[1200,1200,1000,975,1200]);
  assert.deepEqual(regions(rows,3).apparent,[1200,1200,1000,975,1000]);
});

test('exhaustive union of safe upward-closed acceptance sets',()=>{
  const points=[row(),row({P:925}),row({danger:.21}),row({gain:.7}),row({P:925,danger:.21})];
  const vectors=points.map(candidate);
  for(const dimension of [1,2,3])for(let mask=0;mask<32;mask++){
    const data=points.map((r,i)=>({...r,y:mask>>i&1?1275:800}));
    let possible=0;
    for(let selection=0;selection<32;selection++){
      if(mask&selection)continue;
      if(vectors.every((p,i)=>!(selection>>i&1)||vectors.every((q,j)=>
        (selection>>j&1)||!q.axes.slice(0,dimension).every((v,k)=>v>=p.axes[k]))))possible|=selection;
    }
    const a=regions(data,dimension).apparent;
    assert.equal(a.reduce((s,v,i)=>s+(v<1200?1<<i:0),0),possible);
  }
  assert.throws(()=>dominates(vectors[0],vectors[1],0));
});

test('labels in evaluated fold do not decide its eligibility or cuts',()=>{
  const rows=Array.from({length:50},()=>row());
  for(let i=0;i<5;i++){
    const changed=rows.map((r,j)=>fold(j)===i?row({y:1250}):r);
    const a=regions(changed,3);
    assert(a.apparent.every(v=>v===1200));
    assert.deepEqual(a.held,rows.map((_,j)=>fold(j)===i?1000:1200));
    assert.equal(a.parts[i].unsafe,a.parts[i].n);
    assert.equal(a.parts[i].multiple,a.parts[i].n);
    assert.equal(a.unsafeFolds,1);
  }
  const b=regions([row({y:1200})],3);
  assert.equal(b.parts[fold(0)].alone,1);
});

test('optimistic bounds distinguish harmful overshoot, partial cut and deferral',()=>{
  const x=bound([row({B:900,y:740}),row({B:900,y:760}),row({B:980,y:880})],[550,900,930]);
  assert.equal(x.below.flexible,80);
  assert.equal(x.below.fixed,0);
  assert.equal(x.lower.fixed,50);
  assert.equal(x.lower.flexible,50);
});

test('eligibility does not alone imply a safe outcome',()=>{
  const data=[700,900,1200,1550,1850,2100].flatMap(y=>
    Array.from({length:25},()=>row({y})));
  const report=evaluate(data,0);
  assert.equal(report.decision,'retain B');
  assert(report.rules.joint.transfer.baseline.inactive);
  assert.equal(report.eligible.table.general.raw.sampled.further,100);
  assert.equal(report.rules.joint.train.table.general.raw.sampled.further,0);
});
