// Artificial player rows only. No fitted models, game inputs or search.
import test from 'node:test';
import assert from 'node:assert/strict';
import {audit} from './audit.mjs';

const row=(y,weight=1,base=y+100,next=y+50)=>({y,weight,base,next});
const near=(x,y)=>assert(Math.abs(x-y)<1e-10,String(x)+' != '+String(y));

test('band boundaries, combined groups and below-only supplements',()=>{
  const general=[row(799),row(800),row(999),row(1000,3),row(1399,3),row(1400,5),
    row(1799,5),row(1800,7),row(1999,7),row(2000,7),row(2499,7)];
  const extra=Object.freeze(row(700,0,500,300));
  const result=audit([...general,extra]);
  const sizes={general:[11,47],below:[2,2],generalBelow:[1,1],lower:[2,2],
    midLow:[2,6],midHigh:[2,10],upper:[2,14],high:[2,14],intermediate:[4,16],
    under2000:[9,33],upperAll:[4,28]};
  const natural=audit(general);
  for (const [k,pair] of Object.entries(sizes)) {
    assert.deepEqual([result[k].n,result[k].weighted],pair);
    if(k!=='below') assert.deepEqual(result[k],natural[k]);
  }
  assert.equal(extra.weight,0);
  assert.equal(result.below.next.mae,225);
  assert.equal(result.below.raw.weighted.further,1);
  assert.equal(result.general.raw.weighted.further,0);
  near(result.general.effective,47**2/(3+2*9+2*25+4*49));
});

test('both grids include already-low ties, and harm uses the real target',()=>{
  const rows=[row(1040,3,1020,920),row(1001,3,1015,970),
    row(1500,4,1500,1490),row(1751,4,1950,1850)];
  const g=audit(rows).general;
  assert.deepEqual(g.raw.sampled,
    {alreadyLow:2,cuts:4,further:2,helped:1,hurt:3,hurt100:1,crossed:1});
  assert.deepEqual(g.raw.weighted,
    {alreadyLow:7,cuts:14,further:7,helped:4,hurt:10,hurt100:3,crossed:3});
  assert.deepEqual(g.shown.sampled,
    {alreadyLow:3,cuts:3,further:2,helped:1,hurt:2,hurt100:1,crossed:0});
  assert.deepEqual(g.shown.weighted,
    {alreadyLow:10,cuts:10,further:6,helped:4,hurt:6,hurt100:3,crossed:0});
  near(g.base.mae,(3*20+3*14+4*199)/14);
  near(g.base.bias,(-3*20+3*14+4*199)/14);
  near(g.next.shownMae,(3*140+3*51+4*99)/14);
  near(g.next.shownBias,(-3*140-3*51+4*99)/14);
  near(g.gain.gain,g.base.mae-g.next.mae);
  assert.equal(g.gain.lower,null);
  assert.equal(g.gain.upper,null);
});

test('clipping, exact halfway rounding, and a displayed cut without added error',()=>{
  const g=audit([row(1025,2,1025,1024),row(1200,2,-200,-100),row(1400,3,5200,6000)]).general;
  near(g.base.shownMae,(25*2+1200*2+3600*3)/7);
  assert.equal(g.base.shownMae,g.next.shownMae);
  assert.equal(g.shown.sampled.further,1);
  assert.equal(g.shown.sampled.hurt,0);
  assert.equal(g.shown.sampled.helped,0);
  assert.equal(g.raw.sampled.hurt100,1);
  // A cut of 200 may fix an overestimate. Hurt100 measures added absolute error.
  const helped=audit([row(1000,1,1250,1050)]).general;
  assert.equal(helped.raw.sampled.hurt100,0);
  assert.equal(helped.raw.sampled.helped,1);
});

test('paired bootstrap holds source and six true-band masses fixed',()=>{
  const rows=[row(700),row(710,1,910,860),row(620,0,620,720),row(640,0,640,740),
    row(1800,4,1825,1900),row(1900,4,1950,2025),row(2000,4,2100,2000),row(2100,4,2200,2100)];
  const result=audit(rows,500);
  // Each within-stratum paired contrast is constant even though absolute errors vary.
  const expected={general:(100-600+800)/18,below:-25,generalBelow:50,upper:-75,
    high:100,upperAll:12.5,under2000:(100-600)/10};
  for (const [k,v] of Object.entries(expected)) {
    for(const z of ['gain','lower','upper']) near(result[k].gain[z],v);
  }
  assert.deepEqual(result.general,audit(rows.filter(r=>r.weight),500).general);
});

test('reproducible percentile limits and unsupported strata',()=>{
  const pair=[row(1000,2,1100,1000),row(1100,2,1100,1200)];
  const a=audit(pair,5000);
  assert.deepEqual(a,audit(pair,5000));
  assert.deepEqual(a.midLow.gain,{gain:0,lower:-100,upper:100});
  assert.deepEqual(a.general.gain,a.midLow.gain);
  const sparse=audit([...pair,row(2499,7)],100);
  assert.equal(sparse.general.gain.lower,null);
  assert.equal(sparse.high.gain.upper,null);
  assert.equal(sparse.high.gain.gain,50);
  assert.equal(sparse.midLow.gain.upper,100);
  assert.equal(sparse.below.base.mae,null);
  assert.equal(sparse.below.effective,0);
  assert.equal(sparse.below.raw.weighted.further,0);
  assert.deepEqual(sparse.below.gain,{gain:null,lower:null,upper:null});
  const onlyExtra=audit([row(900),row(740,0),row(760,0)],100);
  assert.equal(onlyExtra.generalBelow.n,0);
  assert.equal(onlyExtra.below.gain.lower,50);
  assert.equal(onlyExtra.general.n,1);
});

test('invalid inputs never silently change the denominator',()=>{
  for(const rows of [[],[row(700,0)],[row(800,0)],[row(0)],[row(2500)],[row(900,2)],
    [row(1000,.5)],[row(999,-1)],[row(1300,NaN)],[row(900,1,Infinity)],
    [row(1200,3,1000,NaN)],[row(1200,1),row(1350,2)],[row(1800,3),row(2000,4)]]) {
    assert.throws(()=>audit(rows));
  }
  for(const reps of [-1,.5,NaN,Infinity,'10']) assert.throws(()=>audit([row(1000)],reps));
});
