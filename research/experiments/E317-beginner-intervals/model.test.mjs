import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roleFor,validate} from './panel.mjs';
import {combine,range,offset,shape,intervals,calibrate,train,inputs,predict} from './model.mjs';
import {uncertainty,points} from './metrics.mjs';
import {Chess} from '../../../lib/chess.js';

test('allocate entire histories and keep the starting band across later games',()=>{
  assert.deepEqual(Array.from({length:10},(_,i)=>roleFor(i)),
    [...Array(4).fill('train'),'calibration','calibration',...Array(4).fill('test')]);
  const group=[0,1,2].map(i=>({at:String(i),role:'test',sample:'general',focal:'x',
    stratum:'below',players:[{id:'x',rating:799+i},{id:String(i)}]}));
  validate(group);
  assert.throws(()=>validate([group[0],group[1],{...group[2],role:'train'}]));
  assert.throws(()=>validate([group[0],group[0],group[2]]));
});
const row={plain:1100,delta:-600,signal:80};
test('downward cap, both tapers and horizon isolation',()=>{
  const score=x=>combine([{...row,...x}],1);
  assert.equal(score({}).local,800);
  assert.equal(score({signal:42.5}).correction,-150);
  assert.equal(score({plain:1300}).correction,-150);
  for(const x of [{plain:1450},{signal:20},{delta:33}])assert.equal(score(x).local,score(x).plain);
  assert.deepEqual(combine([row,null,null],1),score({}));
  assert.equal(combine([row,row,{...row,delta:1200}],3).local,1100);
  assert.throws(()=>combine([row],3));
});
test('training and inference keep labels and clocks out of the feature set',()=>{
  const prior={index:{line:{},single:{},sequence:{},local:{}},plain:{constant:1250}};
  const a=inputs(Chess,['e2e4','e7e5','g1f3','b8c6'],'300+0',prior);
  const rows=Array.from({length:100},(_,i)=>({role:'fit',rich:a[i%2?'w':'b'],y:900+i*2}));
  const model=train(rows);
  assert(!model.low.names.some(k=>/clock|result|rating|sample|role|focal|player/i.test(k)));
  assert.deepEqual(predict(model,a.w),predict(model,{...a.w,rating:5000,clock:[9],sample:'below'}));
  assert.throws(()=>train([{...rows[0],role:'test'}]));
});
test('finite sample conformal rank and inclusive outward endpoints',()=>{
  assert.equal(offset(Array.from({length:10},(_,i)=>9-i)),9);
  assert.throws(()=>offset(Array(8).fill(1)));
  assert.deepEqual(range(601,1399),{lo:601,hi:1399,lower:600,upper:1400,shown:true});
  assert.equal(range(599,1399).shown,false);
  assert.throws(()=>range(2,1));
});
test('local shape is asymmetric and ignores the target and sample at inference',()=>{
  const r={local:950,signal:50,correction:-50};
  const pool=Array.from({length:120},(_,i)=>({...r,error:i-90}));
  const model={pool,symmetric:300,offsets:{general:50},worst:150};
  assert.deepEqual(shape(pool,r),[865,973]);
  assert.deepEqual(intervals(model,{...r,y:1700,general:true}),intervals(model,{...r,y:500}));
  assert.throws(()=>calibrate([{role:'test'}],[]));
});
test('calibration takes a common worst band correction, never looks up an individual band',()=>{
  const r={local:1200,signal:30,correction:-80,general:true};
  const shape=Array.from({length:120},()=>({...r,y:1200,role:'shape'}));
  const cal=[600,900,1200,1500,2000].flatMap(y=>Array(10).fill({...r,y,role:'calibration'}));
  const m=calibrate(shape,cal);
  assert.equal(m.worst,800);
  assert.equal(intervals(m,r).conservative.shown,false);
});
test('missing ranges and directional misses remain in the denominator',()=>{
  const a=uncertainty([500,700,1400].map(y=>({...range(600,1100),y})).concat({...range(0,2000),y:1200}));
  assert.equal(a.all.hits,2);assert.equal(a.shown.n,3);assert.equal(a.shown.hits,1);
  assert.equal(a.all.above,1);assert.equal(a.all.below,1);assert(!a.pass);
  assert.equal(uncertainty([{...range(0,2000),y:1000}]).shown.rate,null);
});
test('count existing underestimates including raw and rounded ties',()=>{
  const p=points([{y:800,plain:800,local:740},{y:800,plain:810,local:730},{y:800,plain:760,local:751}],'local');
  assert.equal(p.further,2);assert.equal(p.furtherShown,2);assert.equal(p.hurt,3);
});
