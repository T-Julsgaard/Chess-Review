import assert from 'node:assert/strict';
import test from 'node:test';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {fold} from '../E380-tail-information/tails.mjs';
import {arms,grouping,negative,prepare,boost} from './boost.mjs';
import {combine,methods,partition,single} from './repeat.mjs';
import {first,evaluate} from './audit.mjs';
import {exclude} from './exclude.mjs';

const fail=()=>{throw Error('forbidden input');};
const near=(x,y,e=1e-8)=>assert(Math.abs(x-y)<e);
const vector=k=>({shipped:1000+17*(k%61),u:k%13,v:k%7,constant:1,ref:900+k%29});
function synthetic(n=300){
  return Array.from({length:n},(_,i)=>({rich:vector(i),split:'train',weight:1,
    ratingTarget:(i%13)*27-120-(i%7)*25+50*(i%3)}));
}

test('repeated and sham are complete permutations with exactly one of each game',()=>{
  const ids=Array.from({length:25},(_,i)=>i*11);
  const a=grouping(ids,'repeated'),b=grouping(ids,'sham');
  assert.deepEqual(grouping(ids,'sham'),b);
  assert.equal(grouping(ids,'independent'),null);
  const pairs=new Set();
  for(let i=0;i<75;i+=3){
    assert.deepEqual(Array.from(a.slice(i,i+3)),[i,i+1,i+2]);
    const g=Array.from(b.slice(i,i+3));
    assert(g.every((v,j)=>v%3===j));
    const owners=g.map(x=>Math.floor(x/3));
    assert.equal(new Set(owners).size,3);
    for(const x of owners)for(const y of owners)if(y>x)pairs.add(x+':'+y);
  }
  assert.equal(pairs.size,75);assert.equal(new Set(b).size,75);
  assert.throws(()=>grouping(ids.concat(ids[0]),'sham'));
});

test('both pairing gradients equal negative finite differences including clipped residuals',()=>{
  const e=Array.from({length:30},(_,i)=>(i*179%811)-383);
  const huber=x=>Math.abs(x)<=250?.5*x*x:250*(Math.abs(x)-125);
  for(const arm of arms){
    const order=grouping(Array.from({length:10},(_,i)=>i),arm);
    const gradient=negative(e.map(x=>-x),order,new Float64Array(e.length));
    function loss(v){
      let sum=v.reduce((s,x)=>s+huber(x),0);
      if(order)for(let k=0;k<order.length;k+=3){
        const [i,j,l]=order.slice(k,k+3);
        sum+=.25*(huber(v[i]-v[j])+huber(v[i]-v[l])+huber(v[j]-v[l]));
      }
      return sum;
    }
    for(let i=0;i<e.length;i++){
      const perturbed=h=>loss(e.map((x,j)=>j===i?x+h:x));
      near(gradient[i],(perturbed(-.01)-perturbed(.01))/.02,1e-6);
    }
    near(gradient.reduce((s,x)=>s+x,0),e.reduce((s,v)=>s-Math.max(-250,Math.min(250,v)),0));
  }
});

test('unit histogram reproduces E322 on odd and even sample sizes with ties',()=>{
  for(const n of [297,300]){
    const rows=synthetic(n),matched=boost(prepare(rows),null);
    assert.deepEqual(matched,fitWeighted(rows));
  }
  const invalid=synthetic();
  invalid[0].weight=2;assert.throws(()=>prepare(invalid));
  const leak=synthetic();leak[0].rich.rating=1600;assert.throws(()=>prepare(leak));
});

test('paired tree predictions can differ from both ordinary and sham with unchanged training rows',()=>{
  const rows=synthetic(300),copy=structuredClone(rows),data=prepare(rows);
  const [a,b,c]=arms.map(k=>boost(data,grouping(Array.from({length:100},(_,i)=>i),k)));
  assert.notDeepEqual(a,b);assert.notDeepEqual(b,c);
  assert.deepEqual(rows,copy);
});

test('whole held players never enter training, and targets account for drift',()=>{
  const general=Array.from({length:50},(_,i)=>{
    const row={role:'fit',sample:'general',weight:1};
    if(fold(i)===0){
      for(const k of ['x','gameY','direct','y'])Object.defineProperty(row,k,{get:fail});
      return row;
    }
    return {...row,x:{single:[0,1,2].map(j=>({u:i+j}))},
      gameY:[900,950,960],direct:[905,910,940]};
  });
  const result=partition(general,0);
  assert.equal(result.held.length,general.filter((_,i)=>fold(i)===0).length);
  assert(result.ids.every(i=>fold(i)!==0));
  assert.deepEqual(result.fit.slice(0,3).map(r=>r.ratingTarget),[-5,40,20]);
  general[0].sample='lower';
  assert.throws(()=>partition(general,0));
});

test('first-game forecast never sees later values, supplemental transfer has one vote',()=>{
  const model=Object.fromEntries(arms.map((a,i)=>[a,{source:'rich',names:['shipped','ref'],
    impute:{},initial:i,trees:[]}]));
  const x=single(model,{shipped:1340},1500);
  const values=[x];Object.defineProperty(values,1,{get:fail});
  const result=first({y:1540,values,get ratings(){return fail();}});
  assert.equal(result.v.repeated,1501);
  const part=Array.from({length:5},(_,i)=>[0,1,2].map(()=>({...x,repeated:i*20})));
  assert.equal(combine(part)[0].repeated,40);
  part[1][1].B++;assert.throws(()=>combine(part));
});

test('roster rejects overlap with old focal and late opponents, and earlier game reuse',()=>{
  const games=Array.from({length:6},(_,i)=>({id:'g'+i,focal:'own',fold:1,
    sourceMonth:'2026-06',players:[{id:'own'},{id:'u'+i}]}));
  const roster=(p='stranger',g='new')=>({people:[hash('D025:'+p)],games:[hash('D025:'+g)]});
  assert.equal(exclude(games,roster()).accounts,7);
  for(const r of [roster('own'),roster('u5'),roster('x','g1')])assert.throws(()=>exclude(games,r));
});

test('strict raw, visible and transfer tie vetoes and compression screen',()=>{
  const row=(y,sample='general')=>({y,sample,ratings:[y,y,y],values:Array.from({length:3},
    ()=>Object.fromEntries(methods.map(k=>[k,y])))});
  const general=[701,850,1220,1520,1820,2090].flatMap(y=>Array.from({length:50},()=>row(y)));
  const extras=[row(650,'below'),row(930,'lower')];
  for(const r of general)r.values[0].repeated=1400;
  extras[0].values[0].repeated=550;
  const r=evaluate({general,extras},50);
  assert(!r.screen.pass);
  for(const f of ['raw further vs B','shown further vs B','below targeted shown further vs shipped',
    'compressed first forecasts'])assert(r.screen.failures.includes(f));
  assert.equal(r.one.vs.B.general.shown.sampled.further,150);
  assert.equal(r.one.vs.B.general.raw.sampled.further,150);
  assert(r.averaged.vs.B.general.next.mae<r.one.vs.B.general.next.mae);
});
