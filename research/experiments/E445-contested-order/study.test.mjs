import test from 'node:test';
import assert from 'node:assert/strict';
import {feature,order,score,reversals,analyze,screen} from './order.mjs';

const extra={base:[.04,.06],beginner:[.16,.14],y:1050};
const profile={all:[.9,.7,0,0,0,0,0,0,0,0],contested:[.7,0,0,0,0]};
test('loss ranks use the number of applicable decisions including zeroes',()=>{
  const x=feature(extra,profile);
  assert(x.keep);assert.equal(x.all,-.16);assert.equal(x.contested,-.7/5);
  assert(!feature({...extra,y:1049},profile).keep);
  assert.equal(feature({...extra,y:1100},profile).blend,.06);
  assert.equal(feature(extra,{...profile,contested:[.7,0,0,0]}).contested,null);
  assert.throws(()=>feature(extra,{...profile,contested:[NaN]}));
  assert.throws(()=>feature({...extra,base:[null,.1]},profile));
});

const rows=[
  {id:0,side:0,base:.01,blend:.04,all:-.2,contested:-.1,keep:true},
  {id:0,side:1,base:.02,blend:.18,all:-.2,contested:-.3,keep:false},
  {id:1,side:1,base:.05,blend:.01,all:-.1,contested:null,keep:true}
];
test('unsupported selected games stay selected and outside the ordering',()=>{
  const x=analyze(rows,2,445,false);
  assert.equal(x.flags,2);assert.equal(x.eligible,1);
  assert.equal(x.metrics.contested.selected,2);assert.equal(x.metrics.base.selected,1);
  assert.equal(x.metrics.all.selected,1.5);
  assert.equal(x.changes.gain,.5);assert.equal(x.changes.filter,.25);
  assert.equal(x.balance,1);assert.equal(x.metrics.contested.swaps,1);
  assert.equal(x.check.contested.same,1);assert.equal(x.check.contested.improved,1);
});
test('ties in AUC and selected volume are shared with player multiplicities',()=>{
  const r=rows.slice(0,2).map((v,id)=>({...v,id}));
  const y=score(order(r,'all'),[2,1],2);
  assert.equal(y.auc,.5);assert.equal(y.selected,2/3);
  assert.equal(reversals(r,'all').tieChange,1);
  assert.equal(reversals(r,'contested').auc,1);
  assert.equal(reversals(r,'base').auc,0);
});
test('no opportunity produces no rate, retaining all cannot improve volume',()=>{
  const empty=analyze([],3,0,false);
  assert.equal(empty.changes.gain,null);assert.equal(empty.changes.rank,null);
  const x=analyze(rows.map(r=>({...r,keep:true,blend:.05})),2,0,false);
  assert.equal(x.changes.gain,0);assert.equal(x.changes.rank,1);
});
test('bootstrap repeats and retains both games from one player',()=>{
  const a=analyze(rows,2,445);
  assert.deepEqual(a,analyze(rows,2,445));
  assert.equal(a.intervals.gain,null);
});
test('direct count and grouped AUC agree across ties and reversals',()=>{
  for(let i=0;i<100;i++){
    const r=Array.from({length:13},(_,j)=>({id:j,base:j,side:j%2,x:(j*i+2)%7}));
    const m=score(order(r,'x'),r.map(()=>1),6);
    assert.equal(m.auc,reversals(r,'x').auc);
  }
});
test('intermediate ranking and absolute protection are required separately',()=>{
  const group=()=>({all:{players:50,keptPlayers:23,balance:0,
    changes:{gain:.04,filter:.01,rank:.02},intervals:{gain:[.01,.07]}}});
  const sample=()=>({below:group(),lower:group(),midLow:group(),midHigh:group()});
  const cal=sample(),general=sample();
  assert(screen({cal,general}).advance);
  cal.midHigh.all.changes.rank=-.001;
  assert(!screen({cal,general}).advance);
  cal.midHigh=group();general.midLow.all.balance=-1;
  assert(!screen({cal,general}).advance);
});
