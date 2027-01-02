import test from 'node:test';
import assert from 'node:assert/strict';
import {freeze,isolated,replication} from './freeze.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {checks} from '../E418-switch-benefit/score.mjs';

const rows=Array.from({length:120},(_,i)=>{
  const timing=i%7?Array.from({length:12},(_,k)=>(i+k)%17):null;
  return {x:Array.from({length:190},(_,k)=>(i*k)%23),timing,B:1400,H:840,
    plain:1200,pace:timing?1150:1200,y:[600,900,1100,1500,1900,2100][i%6]};
});
const {fits,proof,summary}=freeze(rows);

test('lock has four dimensioned fits and survives serialization',()=>{
  for(const key of ['plain','pace'])for(const objective of ['natural','protected']){
    assert.equal(fits[key][objective].beta.length,key==='pace'?213:201);
  }
  assert.equal(summary.models,digest(JSON.parse(JSON.stringify(fits))));
  assert.equal(proof,digest(isolated(rows.map(r=>({...r,y:2700-r.y})),fits)));
});

test('missing clocks fall back and ties do not switch',()=>{
  const [a,b]=isolated([rows[0],{...rows[1],H:1200}],fits);
  assert.deepEqual(a.pace,a.plain);
  assert(Number.isFinite(a.pace.protected));
  for(const key of ['plain','pace'])assert.deepEqual(b[key],{natural:null,protected:null});
});

test('reject incomplete panels and unsupported training',()=>{
  assert.throws(()=>replication(rows,{},fits));
  assert.throws(()=>freeze(rows.filter(r=>r.y>=800)));
});

test('meeting the average target does not clear individual harm',()=>{
  const keys=['below','lower','midLow','midHigh','upper','high','general','under2000'];
  const metrics={required:20,fromB:{gain:20,further:0,tie:0},fromR:{gain:-1,further:1,tie:0}};
  const r=checks(Object.fromEntries(keys.map(k=>[k,metrics])));
  assert.equal(r.averages,true);
  assert.deepEqual(r.unsafe,['fromR']);
  assert.deepEqual(r.worseThanRank,['midLow','midHigh']);
});
