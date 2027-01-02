import test from 'node:test';
import assert from 'node:assert/strict';
import {nested} from '../E418-switch-benefit/switch.mjs';
import {added,extended} from './decision.mjs';
import {useful} from './evaluate.mjs';

const levels=[600,915,1100,1450,1900,2100];
const base=Array.from({length:180},(_,i)=>({i,fold:i%5,cell:i%5,
  x:[i%7,i%3,i%9],B:1050+i,y:levels[i%6]+i%10,plain:1120+i,pace:1120+i,
  def:{games:2,opportunities:5,material:i%6},H:840,timing:i%11?Array(12).fill(i%13):null}));

test('encode material only with adequate support and exclude engine loss',()=>{
  const r={...base[0],def:{games:2,opportunities:4,material:3,low:4}};
  assert.deepEqual(added(r,'exposure'),[Math.log1p(4),2,1]);
  assert.deepEqual(added(r,'material'),[Math.log1p(4),2,1,.75]);
  assert.deepEqual(added({...r,def:{...r.def,low:0}},'material'),added(r,'material'));
  assert.deepEqual(added({...r,def:{...r.def,games:1}},'material'),[Math.log1p(4),1,0,0]);
  assert.deepEqual(added({...r,def:{games:0,opportunities:0,material:0}},'material'),[0,0,0,0]);
  assert.throws(()=>added({...r,def:{...r.def,material:5}},'material'));
});

test('coverage depends on the fixed baseline, including when outer rank cannot switch',()=>{
  const rows=base.map((r,j)=>j?r:{...r,plain:780,pace:780,def:null});
  const prior=nested(rows,null,3);
  assert.throws(()=>extended(rows,prior.proof,3));
  assert.deepEqual(added({...rows[0],H:1200},'material'),[0,0,0,0]);
});

test('unchanged inner forecasts, complete folds and no impact from held labels',()=>{
  const prior=nested(base,null,3);
  const a=extended(base,prior.proof,3);
  const changed=base.map(r=>r.fold===3?{...r,y:2200+r.i}:r);
  const b=extended(changed,nested(changed,null,3).proof,3);
  assert.deepEqual(a.proof[3],b.proof[3]);
  for(const rows of Object.values(a.held)){
    assert.equal(rows.length,base.length);
    for(const [j,r] of rows.entries())if(!base[j].timing)assert.deepEqual(r.decision.plain,r.decision.pace);
  }
  assert.throws(()=>extended([...base,base[0]],prior.proof,3));
  assert.throws(()=>extended(base.map(r=>r.i?r:{...r,cell:1}),prior.proof,3));
});

test('changing only material never affects the exposure control',()=>{
  const ref=nested(base,null,3);
  const x=extended(base,ref.proof,3);
  const y=extended(base.map(r=>({...r,def:{...r.def,material:0}})),ref.proof,3);
  assert.deepEqual(x.held.exposure,y.held.exposure);
  assert.notDeepEqual(x.held.material,y.held.material);
});

test('check both intermediate bands and scales, further cuts and both lower limits',()=>{
  const prior={},tables={};
  for(const k of ['grid','raw']){
    prior[k]={table:{general:{fromR:{further:5}}}};
    tables[k]={general:{R:{further:4}},midLow:{original:{gain:0}},midHigh:{original:{gain:1}}};
  }
  const ok={checks:{retained:true},tables,ci:{general:{lower:1}},control:{general:{lower:.01}}};
  assert(useful(ok,prior));
  assert(!useful({...ok,control:{general:{lower:0}}},prior));
  tables.raw.midHigh.original.gain=-.1;
  assert(!useful(ok,prior));
  tables.raw.midHigh.original.gain=1;
  tables.grid.general.R.further=5;
  assert(!useful(ok,prior));
});
