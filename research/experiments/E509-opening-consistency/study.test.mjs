import {test} from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {extract} from '../E493-step-benefit/steps.mjs';
import {forecasts as reference} from '../E501-fixed-action/compare.mjs';
import {forecasts as priorSafety} from '../E503-first-step-safety/safety.mjs';
import {book,compare,tokens,signals,forecasts,match} from './repeat.mjs';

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

function game(color='w',first='e2e4',second='g1f3',key='next'){
  return tokens(color,{own:[['start',first,0],[key,second,8]],opposite:[['reply','e7e5',1]]});
}

test('consistent move despite a different position and order, no opposing color match',()=>{
  const games=[game(),game('b'),game('w','g1f3','e2e4','other')];
  const r=compare(games,book([],[]));
  assert.deepEqual(r.x,[1,1,2,2,1,1,1,1,1,1,0,0]);
  assert.equal(r.beyond,0);
  assert.equal(r.broad,2);
  assert.throws(()=>compare(games.slice(1),book([],[])));
});

test('same-color pairs are averaged and common moves are discounted',()=>{
  const items=[game(),game(),game()];
  const withBook=book([{items,fold:0}],[]);
  assert.equal(withBook.w.total,1);
  assert.equal(withBook.w.moves.get('g1f3'),1);
  const a=compare(items,withBook);
  assert.equal(a.x[0],3);
  assert.equal(a.x[10],2);
  assert.equal(a.x[11],1);
  assert(a.x[9]<compare(items,book([],[])).x[9]);
  assert.equal(a.beyond,3);
  assert.equal(a.broad,6);
});

test('no repeat, including disjoint responses as Black',()=>{
  const black=(key,u)=>tokens('b',{own:[[key,u,1]],opposite:[]});
  const r=compare([black('a','d7d5'),black('b','c7c5'),game()],book([],[]));
  assert.equal(r.x[9],-.5);
  assert.equal(r.broad,0);
  assert.equal(r.beyond,0);
});

test('references exclude the entire outer fold and the training row fold',()=>{
  const groups=[0,1,2,3,4].map(fold=>({fold,items:[game(),game(),game()]}));
  const before=signals(groups,2);
  groups[2].items[0]=game('w','c2c4');
  assert.deepEqual(before[0],signals(groups,2)[0]);
  groups.push({fold:0,items:[game('w','c2c4'),game(),game()]});
  assert.deepEqual(before[0],signals(groups,2)[0]);
  assert.equal(book(groups,[0,2]).w.total,3);
  assert.equal(book(groups,[0,2]).w.moves.has('c2c4'),false);
});

test('fit matches E503, rotating held labels cannot change the held scores',()=>{
  const {data,archive,prior}=fixture();
  const groups=archive.held.map(({fold},i)=>({fold,items:[game(),game(),game('w',i%3?'e2e4':'d2d4')]}));
  const a=forecasts(data,archive,groups);
  const {out}=reference(data,archive,prior,'down');
  const base=priorSafety(data,archive,out);
  for(const k of ['plain','pace']){
    assert.deepEqual(a.out[k].map(t=>t.p.base),base.out[k].map(t=>t.p));
  }
  for(const t of archive.held)if(t.fold===2)t.y+=500;
  const b=forecasts(data,archive,groups);
  for(const k of ['plain','pace']){
    const held=t=>archive.held[t.i].fold===2;
    assert.deepEqual(a.out[k].filter(held),b.out[k].filter(held));
  }
});

test('matching conserves each stratum and breaks ties by ordinal',()=>{
  const row=(i,fold,clock,base,repeat)=>({i,fold,clock,scores:{base,repeat}});
  const r=match([row(4,1,true,.8,.4),row(3,1,true,.3,.4),row(5,1,false,.6,.9),row(6,2,true,.7,.1)]);
  assert.deepEqual([...r],[3,6]);
});
