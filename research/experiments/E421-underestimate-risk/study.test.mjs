import test from 'node:test';
import assert from 'node:assert/strict';
import {fit,probability,sigmoid} from './logistic.mjs';
import {nested,features} from './nested.mjs';
import {compare,adjusted} from './audit.mjs';
import {nested as baseline} from '../E418-switch-benefit/switch.mjs';

const base={B:1250,H:840,plain:1100,pace:1120,y:800,x:[2,4,0],timing:Array(12).fill(.3)};

test('constant features predict the training rate and extremes stay finite',()=>{
  const model=fit([0,0,1,0].map(t=>({x:[4],t})));
  assert(Math.abs(probability(model,[5])-.25)<1e-10);
  assert.equal(sigmoid(1000),1);
  assert.equal(sigmoid(-1000),0);
  assert.throws(()=>fit([{x:[1],t:1}]));
});

test('standardized logistic fit satisfies the penalized equation and affine invariance',()=>{
  const rows=[-1,-1,1,1].map(x=>({x:[x],t:Number(x>0)}));
  const m=fit(rows),v=probability(m,[1]);
  assert(Math.abs(v-1+.05*m.beta[1])<=1e-6);
  assert(Math.abs(m.beta[0])<1e-9);
  const a=fit(rows.map(({x,t})=>({x:[x[0]*2+9],t})));
  assert(Math.abs(probability(a,[11])-v)<1e-9);
  assert.deepEqual(m,JSON.parse(JSON.stringify(m)));
});

test('the score control excludes additional features and both arms ignore labels',()=>{
  const r={...base,x:[7,8,2],y:1250,timing:Array(12).fill(1)};
  assert.deepEqual(features(r,'pace','natural'),features(base,'pace','natural'));
  assert.notDeepEqual(features(r,'pace','protected'),features(base,'pace','protected'));
  for(const key of ['plain','pace'])for(const o of ['natural','protected'])
    assert.deepEqual(features(r,key,o),features({...r,y:400},key,o));
});

test('the new penalty never creates extra switches',()=>{
  const r={decision:{plain:{protected:null},pace:{protected:.2}}};
  const risk={plain:{natural:null,protected:null},pace:{natural:.1,protected:.3}};
  const out=adjusted(r,risk);
  assert.equal(out.plain.natural,null);
  assert(out.pace.natural>0&&out.pace.protected<0);
  assert.throws(()=>adjusted(r,{...risk,pace:{natural:null,protected:0}}));
});

test('paired risk audit includes endpoints and counts every opportunity',()=>{
  const rows=[0,1,0,1].map(t=>({t,protected:t,natural:.5}));
  const v=compare(rows,100);
  assert.equal(v.by.protected.brier,0);
  assert.equal(v.by.protected.bins.at(-1).n,2);
  assert.equal(v.lower,.25);
  assert.equal(v.upper,.25);
  assert(v.improved);
});

test('held changes cannot enter the switch training set through rank or scale',()=>{
  const rows=Array.from({length:180},(_,i)=>({...base,i,fold:i%5,cell:i%5,
    x:[i%7,i%3,i%9],B:1050+i,y:[600,915,1100,1450,1900,2100][i%6]+i%10,
    timing:i%11?Array(12).fill(i%13):null,pace:i%11?1120:1100}));
  const a=nested(rows,null,3);
  const b=nested(rows.map(r=>r.fold===2?{...r,y:2200-r.y}:r),null,3);
  assert.deepEqual(a.evidence[2],b.evidence[2]);
  assert.deepEqual(a.compact,baseline(rows,null,3).compact);
  for(const [j,row] of rows.entries())if(!row.timing)assert.deepEqual(a.risks[j].plain,a.risks[j].pace);
  assert.deepEqual(a.proof[2],b.proof[2]);
  assert(a.proof[2].inner.every(v=>!v.used.includes(2)&&!v.used.includes(v.j)));
  assert.throws(()=>nested(rows.map(r=>r.i===1?{...r,cell:0}:r),null,3));
});
