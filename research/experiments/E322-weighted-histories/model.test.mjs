import test from 'node:test';
import assert from 'node:assert/strict';
import {training,guard,percentile,screen,select,evaluate,weights,predict} from './model.mjs';
import {audit} from './audit.mjs';

const tail={.9:30,.95:80};
const row={role:'fit',extra:false,fold:2,y:1000,plain:{x:1},direct:[900,950,850],oof:[750,850,1100]};
test('residual input depends only on held-out predictions for original fitting rows',()=>{
  const a=training(row,.5,true);
  assert.deepEqual(a,{rich:{x:1,refMean:900,refSpan:350},weight:1,split:'train',ratingTarget:100});
  assert.deepEqual(training({...row,direct:[1,1,1]},.5,true),a);
  const added={...row,extra:true,fold:null,oof:null};
  assert.equal(training(added,.5,true).rich.refSpan,100);
  assert.equal(training(added,.5,true).weight,.5);
  assert.equal(training(added,0,false).weight,0);
  assert.throws(()=>training({...row,oof:null},1,true));
  assert.throws(()=>training({...row,role:'cal'},1,true));
  assert.throws(()=>training({...row,extra:true},1,true));
});
test('agreement vetoes conflicting directions, margin and ceiling constrain cuts',()=>{
  assert.equal(guard(1200,1100,1300,tail).agree,1200);
  assert.equal(guard(1200,1250,1300,tail).agree,1250);
  const a=guard(1200,825,925,tail);
  assert.equal(a.agree,925);assert.equal(a.low1000m0,1062.5);
  assert.equal(a.low1100m100,1025);assert.equal(a.tail95,1005);
  assert.equal(guard(950,850,960,tail).low1200m0,950);
  assert.equal(guard(1650,1200,1090,tail).low1200m0,1650);
});
test('weighted upper quantile preserves the population mass',()=>{
  assert.equal(percentile([{value:120,weight:1},{value:20,weight:9}],.9),20);
  assert.equal(percentile([{value:120,weight:1},{value:20,weight:9}],.95),120);
  assert.throws(()=>percentile([{value:0,weight:0}],.95));
});
const fixture=()=>[700,900,1200,1500,1900,2050].map(y=>({y,base:y+200,next:y,weight:1}));
test('reject any raw or displayed further cut even if aggregate gains are positive',()=>{
  const unit=audit(fixture());
  assert(screen(unit,unit).pass);
  const a=audit([...fixture(),{y:1200,base:1200,next:1199,weight:1}]);
  assert(!screen(a,unit).safe);
  const b=audit([...fixture(),{y:900,base:920,next:860,weight:1}]);
  assert(!b.general.raw.sampled.further&&b.general.shown.sampled.further);
  assert(!screen(b,unit).pass);
  const c=audit(fixture().map(r=>({...r,next:r.y===1900?1600:r.next})));
  assert(!screen(c,unit).pass);
  assert.equal(select({direct_w16:c,residual_w16:b}).selected,'base');
});
test('a later test cannot change the finalist and no metadata enters predictions',()=>{
  const tree={source:'rich',names:['x'],impute:{},initial:950,trees:[]};
  const pairs=Object.fromEntries(weights.map(w=>[w,{direct:tree,residual:{...tree,initial:-50},tail}]));
  const model={map:{intercept:0,slope:1},pairs};
  const pred=predict(model,row);
  assert.deepEqual(pred,predict(model,{...row,weight:999,y:2099,extra:true,role:'test'}));
  assert.equal(Object.keys(pred).length,68);
  const test=fixture().map(r=>({...r,role:'test',plain:row.plain,direct:Array(3).fill(r.base)}));
  const selected={selected:'base',protected:null,direct:'direct_w0',residual:'residual_w0'};
  assert.deepEqual(evaluate(test,model,selected).finalists,selected);
  assert.throws(()=>evaluate(test,model));
});
