import test from 'node:test';
import assert from 'node:assert/strict';
import {cause,bounded,reconcile,adjustment,risk} from './disagree.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

test('cancellation and rounding can both be required',()=>{
  assert.deepEqual(cause(1000,1050,950),{type:'dependent',exact:true,neither:true});
  assert.deepEqual(cause(1001,1050,950),{type:'dependent',exact:false,neither:true});
});
test('opposition alone does not establish cancellation near a boundary',()=>{
  assert.equal(cause(980,974,981).type,'opposed');
  assert.equal(cause(1000,1030,1010).type,'other');
  assert.throws(()=>cause(1000,1001,1003));
});
test('a repeated match is distinct from three identical displays',()=>{
  const game=(y,a,b)=>{
    const score=raw=>({raw,shown:display(raw)});
    return {y,rms:score(a),candidate:score(b),half:score((a+b)/2),bounded:score(bounded(a,b,50))};
  };
  const t=reconcile([{games:[game(1000,1040,960),game(1050,1050,1050),game(1050,1050,1150)]}]);
  assert.deepEqual([t.added,t.lost,t.retained,t.result.half.histories[2]],[1,1,1,1]);
});
test('a bounded change is monotone in both inputs through the cap',()=>{
  for(let n=-120;n<=120;n++){
    assert(Math.abs(bounded(n,0,50)-n)<=50);
    assert(bounded(n,0,50)<=bounded(n+1,0,50));
    assert(bounded(0,n,50)<=bounded(0,n+1,50));
  }
  assert.equal(bounded(80,40,5),75);
  assert.equal(bounded(80,88,5),84);
});
const pair=(gap,flag=false)=>[{half:{shown:gap},flag:false},{half:{shown:0},flag}];
test('zero gaps count half in risk and drop out only in matched strict rates',()=>{
  const p=[pair(0,true),pair(-50,true),pair(50)];
  assert.equal(risk(p).flagged.error,.75);
  assert.equal(risk(p).flagged.strict,1);
  assert.deepEqual(adjustment([p],461),{quiet:1,flagged:1,strata:1,weight:.5,delta:1,ci:null});
});
test('never pool distinct gaps or bands in matched estimates',()=>{
  const p=[pair(-50,true),pair(100)];
  assert.equal(adjustment([p,[pair(50)]],461).delta,null);
  const a=adjustment([[...p,pair(50),pair(-50)],[pair(50,true),pair(-50)]],461);
  assert.equal(a.strata,2);
  assert(Math.abs(a.delta+1/7)<1e-10);
});
test('bootstrap replicates with fixed seeds',()=>{
  const p=[Array.from({length:200},(_,i)=>pair(i%3?50:-50,i%2===0))];
  const a=adjustment(p,461);
  assert(a.ci[0]<0&&a.ci[1]>0);
  assert.deepEqual(adjustment(p,461),a);
});
