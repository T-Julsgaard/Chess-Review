import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,enrich,describe,choose,safe,ceiling} from './eligibility.mjs';

const loss=(all=[],severe=true,lostMate=false)=>({all,severe,lostMate});
const game=(type='free',p=.91,q=.88)=>({type,signal:{moves:{p},peers:{p:q}},risk:{realized:0,n:21,adverse:0},
  status:'none',unproved:false,taken:false,vote:true,both:false});
test('partition retains support and existing decisions before checking losses',()=>{
  const v=loss([.30,.31],true,true);
  assert.equal(classify(null,v),'unsupported');assert.equal(classify(-1,v),'low');
  assert.equal(classify(1,loss([],false)),'high');assert.equal(classify(0,v),'mate');
  assert.equal(classify(0,loss([.30,.31])),'repeat');
  assert.equal(classify(0,loss([.30-1e-13,.29])),'single');
  assert.equal(classify(0,loss([.299,.29])),'split');
  assert.equal(classify(0,loss([.299],false)),'free');
  assert.throws(()=>classify(0,loss([.5],false)));
});
test('profiles follow original indices even after excluding higher ratings',()=>{
  const a=Array.from({length:3},()=>({old:0,n:1,eligible:true,vote:true}));
  const players=[{y:1850},{y:1000,games:Array(3).fill({legacy:{severe:false,lostMate:false,raw:0}})}];
  const d=Array(6).fill({base:[1,.8]}),v=[null,null,null,...Array(3).fill(loss([0],false))];
  assert.equal(enrich([{games:a}],0,players,d,v),1);
  assert(a.every(g=>g.type==='free'&&!g.both));
  v[4]=loss([.5]);assert.throws(()=>enrich([{games:a}],0,players,d,v));
});
test('increment is exclusive to nonjoint severity, with separate old votes and RMS ranks',()=>{
  for(const k of ['unsupported','low','high','mate','single','repeat','free','split']){
    const g=game(k);
    assert.equal(choose(g,'moves',false,true),Number(k==='split'));
    assert.equal(choose(g,'moves',false,false),Number(['free','split'].includes(k)));
    assert.equal(choose(g,'peers',true,true),0);
    g.vote=false;assert.equal(choose(g,'moves',false,true),0);
    assert.equal(choose(g,'moves',true,true),Number(k==='split'));
  }
  assert.equal(choose(game('split',null),'moves',true,true),0);
});
test('safety is independent of the selector and excludes unresolved checks',()=>{
  for(const field of [{risk:{realized:1}},{status:'offer'},{unproved:true}]){
    const g={...game('split'),...field};
    assert(!safe(g));assert.equal(choose(g,'moves',false,true),1);
  }
  const x=describe([game(),game('split',.94,.97)]);
  assert.equal(x.free.overlap,0);assert.equal(x.split.overlap,1);
});
test('hindsight never scores worse sides, even if those would qualify',()=>{
  const rows=[game(),{...game(),unproved:true},game('low')].map(g=>
    ({pair:[g,game()],weight:1,stratum:'a'}));
  const result=ceiling(rows,g=>g.type==='free',()=>true,477);
  assert.equal(result.cleaner,1);assert.equal(result.worse,0);
  assert.equal(result.delta,1/3);assert.equal(result.ci[0],0);
  assert.equal(ceiling([],()=>true,()=>true,477).delta,null);
});
