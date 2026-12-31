import test from 'node:test';
import assert from 'node:assert/strict';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {proposal,forecast,labels,grid,calibrate,apply,impact,screen,confirm} from './model.mjs';

const constant=value=>({constant:value});
const prior=constant(900),trees={danger:constant(-.1),gain:constant(.5)};
const rules={primary:0,alone:.2,gap:200};
const rich=Object.fromEntries(Array.from({length:179},(_,i)=>['x'+i,i]));
const game={x:{plain:{shipped:1100},rich},direct:[910,1200,1190]};
const row=(y,danger,gain=1,h=800)=>({role:'cal',weight:1,y,b:1100,h,danger,gain,action:grid(h)<1100});

test('visible action label equals union at grid ties and both caps',()=>{
  const values=[-20,0,24,25,26,74,75,725,748,749,750,774,775,800,875,1001,4974,4999,5001];
  let actions=0;
  for(const a of values)for(const h of values)for(const y of values){
    const t=labels(a,h,y);
    if(grid(h)>=grid(a))assert.equal(t.gain,null);
    else{
      assert.equal(!!t.danger,unsafe(a,h,y));actions++;
      assert(Math.abs(t.gain)<=1);
      assert(Math.sign(t.gain)===Math.sign((a+h)/2-y));
    }
  }
  assert(actions>500);
  assert.deepEqual(labels(1100,800,1076),{danger:1,gain:-.84});
  assert.equal(labels(1100,800,1050).danger,0);
  assert(labels(1100,800,1050).gain<0);
});

test('forecasts exclude targets, sample, weight, identity and result',()=>{
  const v=forecast(game,prior,trees);
  assert.equal(v.b,1100);assert.equal(v.h,900);
  assert.deepEqual(forecast({...game,y:2300,gameY:[2300,2301,2302],role:'test',
    player:444,weight:14,result:0,sample:'general'},prior,trees),v);
  const x=proposal(game,prior).rich;
  assert.equal(x.spanB,290);assert.equal(x.deltaBH,200);
  assert.equal(Object.keys(x).length,183);
  assert.throws(()=>proposal({...game,direct:[1,2]},prior));
  assert.throws(()=>proposal({...game,direct:[1,2,NaN]},prior));
});

test('unsafe minima are strict and gain can reject a safe but costly overshoot',()=>{
  const rows=[row(800,-.1),row(1200,.1),row(700,.1),row(1300,.05,0),row(1000,.01,-1)];
  const z=calibrate(rows);
  assert.deepEqual(z,{primary:.1,alone:.05,gap:300});
  assert.deepEqual(rows.map(v=>apply(v,z).primary),[800,1100,1100,1100,1100]);
  assert(rows.every(v=>apply(v,z).gap===1100));
  assert.throws(()=>calibrate([{...rows[0],role:'test'}]));
  assert.throws(()=>apply(rows[0],{}));
  assert.throws(()=>apply({...rows[0],action:false},z));
});

test('no unsafe calibration action, no eligible action and zero-sized threshold all differ',()=>{
  const all=calibrate([row(700,.8),row(900,.1)]);
  assert.deepEqual(all,{primary:null,alone:null,gap:0});
  assert.equal(apply(row(900,1.3),all).primary,800);
  const zero=calibrate([row(1200,0),row(1300,.2)]);
  assert.equal(zero.primary,0);
  assert.equal(apply(row(600,0),zero).primary,1100);
  assert.equal(apply(row(600,-.1),zero).primary,800);
  const tied=row(900,-.2,1,1080);
  const none=calibrate([tied]);
  assert.equal(apply(tied,none).primary,1100);
  assert.equal(apply(row(900,-.8,1,1200),none).primary,1100);
});

test('action denominators, discordant gain and empty upper limits',()=>{
  const pair=(base,next,y)=>({base,next,y,weight:1});
  const a=pair(1080,980,1040),b=pair(1120,1020,1060);
  const c=impact([a,b,pair(1000,1000,900)],true);
  assert.equal(c.rawOnly,1);assert.equal(c.displayOnly,1);assert.equal(c.cuts,2);
  assert.equal(c.upper95,1-Math.sqrt(.05));assert.equal(c.rate,2/3);
  assert.equal(impact([a],false).upper95,null);
  assert.equal(impact([pair(1000,950,1001)],true).upper95,null);
  assert.equal(impact([pair(900,900,900)],true).perCut,null);
  assert.throws(()=>impact([{...a,weight:2}],true));
});

test('supplements cannot fill natural minimum and still veto further cuts',()=>{
  const items=n=>[700,900,1100,1500,1900,2100].flatMap(y=>
    Array.from({length:y===700?n:100},()=>({y,weight:1,base:y+100,next:y})));
  const extra={y:725,weight:0,base:900,next:800};
  const t=audit([...items(99),extra,extra],100);
  assert.deepEqual(screen(t,t,true).missing,['below']);
  const ok=audit([...items(100),extra,extra],100);
  assert(screen(ok,ok,true).pass);
  const harm=audit([...items(100),extra,{...extra,base:700,next:650}],100);
  const result=screen(harm,harm,true);
  assert(!result.pass&&result.supplementCuts&&!result.cuts);
});

test('confirmation cannot promote an unselected candidate or consume calibration cases',()=>{
  const rows=[700,750,900,910,1300,1310,1600,1650,1800,1850].map(y=>
    ({...game,y,role:'test',sample:'general',weight:1}));
  const fit={selected:'base',trees,rules};
  const d=confirm(rows,prior,fit);
  assert.equal(d.pass,false);assert.equal(d.selected,'base');
  assert.equal(d.counts.primary.cuts,10);
  assert.throws(()=>confirm(rows,prior,{...fit,selected:undefined}));
  assert.throws(()=>confirm([{...rows[0],role:'cal'}],prior,fit));
  assert.throws(()=>confirm([{...rows[0],weight:2}],prior,fit));
});
