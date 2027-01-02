import {test} from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {extract} from '../E493-step-benefit/steps.mjs';
import {validate,columns,first,label,gain,forecasts,allocate,interval} from './compare.mjs';

const r={B:1270,R:1220,H:1030,n:3,fraction:.3,y:1190};

test('first actions exclude raw-only raises and ineligible history',()=>{
  assert.equal(first({...r,B:1224},'up'),null);
  assert.equal(first({...r,n:0},'down'),null);
  assert.equal(first(r,'up'),1270);
  assert.equal(display(first(r,'down')),1150);
  assert.notEqual(first(r,'down'),1170);
  assert.equal(display(first({...r,B:1601},'up')),1250);
});

test('partial improvement, tie and already low use the original exact rating',()=>{
  const v=first(r,'down');
  assert.equal(label(r,v),-.6);
  assert.equal(label({...r,y:1175},v),0);
  assert.equal(gain(r,v,true).tie,true);
  assert.equal(gain(r,v,true).further,false);
  assert.equal(gain({...r,y:1200},v,true).further,true);
  assert.equal(gain({...r,y:1200},v,false).further,false);
});

function fixture(){
  const held=[],clock=[],deletions=[],data=[];
  for(let fold=0;fold<5;fold++)for(const a of [650,850,1200,1520,1960,2150,1180]){
    const timed=a!==1180;
    clock.push(timed);
    const B=a+180,H=a-50,y=a+(a===850?130:0);
    const trial=i=>({rank:a+80+i,fraction:.3+i/20});
    const p=trial(0),q=trial(timed?3:0);
    held.push({B,H,y,fold,plain:p.rank,pace:q.rank,
      decision:{plain:{protected:p.fraction},pace:{protected:q.fraction}}});
    deletions.push([0,1,2,3,4].filter(k=>k!==fold).map(omitted=>
      ({omitted,plain:trial(omitted),pace:trial(omitted+(timed?3:0))})));
    const x=[B,H,B-H,display(B),display(H),B-display(B),H-display(H),...Array(183).fill(a)];
    data.push({i:held.length*2,x,timing:timed?Array(12).fill(B):null});
  }
  const archive={held,clock,deletions};
  const prior=Object.fromEntries(['plain','pace'].map(key=>[key,held.map(({fold,H},i)=>
    ({...extract(archive,i,key,fold),values:{cost:H}}))]));
  return {data,archive,prior};
}

test('alignment guards check both feature blocks and unique fit identities',()=>{
  const {data,archive}=fixture();
  validate(data,archive);
  for(const entry of [{i:data[1].i},{x:data[1].x},{timing:null},{timing:[0]},{x:[0]}]){
    assert.throws(()=>validate([{...data[0],...entry},...data.slice(1)],archive));
  }
  data[0].x[15]=Infinity;
  assert.throws(()=>validate(data,archive));
});

test('summary, move, clock and combined blocks omit outcome and identity',()=>{
  const {data}=fixture(),row=data[0];
  for(const [name,d] of Object.entries({summary:17,moves:196,clock:29,full:208})){
    assert.equal(columns(row,r,name).length,d);
    assert.deepEqual(columns(row,r,name),columns({...row,i:0},{...r,y:900},name));
  }
});

test('outer labels do not enter a model for that fold and missing clocks use plain',()=>{
  const {data,archive,prior}=fixture();
  const a=forecasts(data,archive,prior,'down');
  archive.held[0].y=2130;
  for(const key of ['plain','pace'])prior[key][0].y=2130;
  const b=forecasts(data,archive,prior,'down');
  assert.deepEqual(a.proof[0],b.proof[0]);
  assert.notDeepEqual(a.proof[1],b.proof[1]);
  assert.deepEqual(a.out.pace[0].pred,b.out.pace[0].pred);
  assert.equal(a.out.pace[6].pred.full,a.out.plain[6].pred.moves);
  assert.equal(a.out.pace[6].pred.clock,a.out.plain[6].pred.summary);
  archive.deletions[0][0].omitted=0;
  assert.throws(()=>forecasts(data,archive,prior,'up'));
});

test('volume matching stays inside fold and clock cells, even with negative ties',()=>{
  const rows=[3,2,1,0].map(i=>({i,clock:i!==0,fold:Number(i===1),cost:i===3,pred:{m:i<2?1:-1}}));
  const {chosen}=allocate(rows,['m']);
  assert.deepEqual([...chosen.values()].map(v=>v.m),[false,true,false,false]);
  assert.throws(()=>allocate([...rows,rows[0]],['m']));
});

test('paired intervals are deterministic and respect sparse support and bands',()=>{
  assert.equal(interval([],r=>r.y),null);
  assert.deepEqual(interval([r],r=>r.y),{mean:r.y});
  const rows=Array.from({length:100},(_,i)=>({y:i<50?750:1100}));
  assert.deepEqual(interval(rows,t=>t.y,200),{mean:925,lo:925,hi:925});
  rows[0].y=200;
  assert.deepEqual(interval(rows,t=>t.y,200),interval(rows,t=>t.y,200));
});
