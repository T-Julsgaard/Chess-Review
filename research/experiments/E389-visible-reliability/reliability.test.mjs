import assert from 'node:assert/strict';
import test from 'node:test';
import {fold} from '../E380-tail-information/tails.mjs';
import {paired as original} from '../E383-repeat-training/audit.mjs';
import {each,bands,oracle,describe,gate,first,baseline,groups,investigate,errors,parity} from './capacity.mjs';
import {examples,predict,matchCount,assess} from './policy.mjs';

const fail=()=>{throw Error('forbidden input');};
const low=[600,900,1200,1550,1900,2250];
const records=(n=100,h=50)=>low.flatMap(y=>Array.from({length:n},(_,i)=>({
  sample:'general',y,S:i<h?y+200:y+300,B:y,x:{shipped:i<h?y+200:y+300}
})));
const dataset=(n,h)=>({general:records(n,h),extra:{
  below:[{y:600,S:600,B:800,sample:'below'}],lower:[{y:930,S:960,B:950,sample:'lower'}]
}});

test('capacity agrees with every subset on tiny populations and exact integer boundaries',()=>{
  for(let n=0;n<=9;n++)for(let h=0;h<=n;h++){
    let max=0;
    const best=Array(n+1).fill(0);
    for(let bits=0;bits<2**n;bits++){
      let k=0,v=0;
      for(let i=0;i<n;i++)if(bits&(1<<i)){k++;v+=Number(i<h);}
      if(10*v>=7*k)max=Math.max(k,max);
      if(k)best[k]=Math.max(best[k],v/k);
    }
    const a=oracle(n,h);
    assert.equal(a.maximum,max);
    for(const c of Object.values(a.ceilings))assert.equal(c.best,c.k?best[c.k]:null);
  }
  assert.equal(oracle(63,21).maximum,30);
  assert.equal(oracle(63,20).maximum,28);
  assert.equal(oracle(1217,377).ceilings[50].k,609);
  assert.throws(()=>oracle(60,61));
});

test('round the score first, use exact pregame rating and count ties and both sensitivity changes',()=>{
  const rows=[{S:1225,y:1020},{S:1224,y:1010},{S:1200,y:999},{S:700,y:1000}];
  const result=describe(rows,'S');
  assert.equal(result.displayed.h,1);
  assert.equal(result.raw.h,0);
  assert.equal(result.roundedTarget.h,2);
  assert.equal(result.scoreRounding.gained,1);
  assert.equal(result.targetRounding.gained,1);
  assert.equal(result.raw.under300,1);
  assert.deepEqual(errors(1200,1000),{displayed:200,raw:200,roundedTarget:200});
  assert.equal(describe([],'S').displayed.rate,null);
});

test('joint capacity checks the sum of band maxima and rejects sparse support',()=>{
  const table=(n,h)=>each([...bands,'general','under2000'],k=>{
    const f=k==='general'?6:k==='under2000'?5:1;
    return {displayed:oracle(n*f,h*f)};
  });
  const result=gate(table(200,33));
  assert.equal(result.checks.general.maximum,282);
  assert.equal(result.checks.general.minimumShown,300);
  assert.deepEqual(result.blocked,['general','under2000']);
  const mixed=table(100,50);
  // One hit count per band gives spare capacity after pooling.
  assert(mixed.general.displayed.maximum>6*mixed.lower.displayed.maximum);
  assert.equal(gate(mixed).checks.general.jointlyPossible,6*mixed.lower.displayed.maximum);
  assert(gate(mixed).open);
  assert(!gate(table(49,49)).open);
  assert(!gate(table(63,21)).beginnerSupport);
});

test('when S is infeasible, perfect B or extra samples cannot open the learner',async()=>{
  const rows=dataset(63,20);
  rows.extra.below=Array(200).fill(rows.extra.below[0]);
  const {results,models}=await investigate(rows,fail);
  assert.equal(results.policy,null);
  assert.equal(models,null);
  assert(!results.stop.open);
  assert(results.stop.blocked.includes('below'));
  assert(gate(results.scores.B.main).open);
  let called=0;
  const open=await investigate(dataset(63,21),async()=>{
    called++;
    return {models:['synthetic'],policy:{synthetic:true}};
  });
  assert.equal(called,1);
  assert(open.results.stop.open);
});

test('first game boundary ignores later observations and excludes held labels from examples',()=>{
  const a=[{shipped:1100}],b=[1050],c=[975];
  for(const x of [a,b,c])Object.defineProperty(x,'1',{get:fail});
  const row=first({role:'fit',sample:'general',weight:1,y:975,x:{single:a},gameY:c,direct:b});
  assert.equal(row.B,1050);assert.equal(row.S,1100);
  assert.throws(()=>first({role:'cal'}));
  const training=records().map((r,i)=>fold(i)===0?{get y(){return fail();},get x(){return fail();}}:r);
  const examplesFull=examples(training,0,true),only=examples(training,0,false);
  assert.deepEqual(Object.keys(examplesFull[0].rich),['shipped','ref']);
  assert.deepEqual(Object.keys(only[0].rich),['shipped']);
  assert.deepEqual(examplesFull.map(x=>x.ratingTarget),only.map(x=>x.ratingTarget));
  const constant={constant:.3,full:{constant:99,names:['shipped','ref']},
    only:{constant:100,names:['shipped']}};
  assert.deepEqual(predict(constant,{...row,get y(){return fail();},get sample(){return fail();}}),
    {constant:.3,full:.99,only:1});
});

test('E383 strengths and intervals reconstruct independently for general and each supplement',()=>{
  const data=dataset(3,2);
  const previous=rows=>original(rows.map(({B,S,y})=>({y,
    v:{shipped:S,B,independent:B,repeated:B,sham:B}})),5000);
  const recorded={one:previous(data.general),transfer:each(['below','lower'],k=>previous(data.extra[k]))};
  parity(data,recorded);
  recorded.transfer.lower.original.shipped.lower.next.bias++;
  assert.throws(()=>parity(data,recorded));
});

test('matched S-only order uses predictions alone and preserves held-fold counts including ties',()=>{
  const rows=records().map((_,i)=>({only:i%4/4,full:i%3===0?.70:.69,get y(){return fail();}}));
  const flags=matchCount(rows);
  assert.deepEqual(flags,matchCount(rows));
  for(let f=0;f<5;f++){
    const ids=rows.map((_,i)=>i).filter(i=>fold(i)===f);
    const chosen=ids.filter(i=>flags[i]);
    assert.equal(chosen.length,ids.filter(i=>rows[i].full>=.70).length);
    assert(Math.min(...chosen.map(i=>rows[i].only))>=Math.max(...ids.filter(i=>!flags[i]).map(i=>rows[i].only)));
  }
});

test('displayed and withheld risks keep their denominators, and empty screens are unresolved',()=>{
  const decorated=records().map((r,i)=>({...r,scores:{constant:.5,only:.5,full:i%100<50?1:0},matched:i%2===0}));
  const output=assess(decorated,{},80);
  const {full,constant,matched}=output.main.general;
  assert.equal(output.effects.general.constant.gain,.25);
  assert.equal(output.effects.general.only.lower,.25);
  assert.equal(full.shown.displayed.rate,1);
  assert.equal(full.withheld.displayed.over300,300);
  assert.equal(full.shown.n+full.withheld.n,decorated.length);
  assert.equal(constant.shown.displayed.rate,null);
  assert.equal(matched.shown.displayed.rate,.5);
  assert(output.developmentPass);
  assert.equal(groups(decorated).under2000.length,500);
  assert.equal(baseline(dataset(100,50)).switchingToB.main.general.raw.sampled.further,0);
});
