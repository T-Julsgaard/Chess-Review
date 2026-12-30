import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

export function check(row,baseline){
  for(const key of ['side','game','mode','name','build','plies','header','depth'])assert.equal(row[key],baseline[key],key);
  const a=row.t,b=baseline.t;
  for(const k of ['visible','visibility','mode','engine','depth','workers','plan','total','batch'])assert.deepEqual(a[k],b[k],k);
  for(const c of ['w','b']){
    const s=a[c],old=b[c],d=row.contents[c];
    for(const k of ['recorded','raw','method','accuracy','decisions','eligible','short','top','primaryTop','tag','described'])
      assert.equal(s[k],old[k],k);
    assert.equal(s.text,d.summary);
    assert.equal(s.method,d.method);assert.equal(d.account,s.recorded);
    assert.equal(!!d.fallback,row.mode==='context'&&s.method==='moves');
    if(s.decisions<10){
      assert.equal(d.state,'short');assert.equal(d.estimate,null);
    }else{
      const primary=s.method==='context'&&row.build==='nnue';
      assert.equal(d.first,primary?s.primaryTop:s.top);
      assert.equal(d.total,s.decisions);
      assert.equal(d.estimate,d.state==='limited'?null:display(old.raw));
      assert.equal(d.source.includes('20,000'),!primary);
      if(d.state==='limited')assert.equal(s.method,'context');
    }
    if(row.name==='loss-context'&&c==='w'&&row.build==='sf19lite'){
      assert.equal(d.state,'limited');assert.equal(d.tail,9);
    }
    if(row.name==='independent'&&c==='w')assert.equal(d.state,'exact');
  }
  assert.equal(row.cost.length,7);
  assert(row.cost.every(v=>Number.isFinite(v)&&v>=0));
}
export function stats(rows,stage){
  assert.equal(rows.length,stage==='pilot'?10:34);
  assert.equal(new Set(rows.map(r=>r.build+'-'+r.name)).size,rows.length);
  const values=rows.flatMap(r=>r.cost).sort((a,b)=>a-b);
  const median=values[Math.floor(values.length/2)],p95=values[Math.ceil(.95*values.length)-1];
  const states={};
  for(const {contents} of rows)for(const d of Object.values(contents))states[d.state]=(states[d.state]||0)+1;
  return {states,median,p95,withinLimit:p95<=2};
}
