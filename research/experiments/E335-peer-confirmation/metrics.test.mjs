import test from 'node:test';
import assert from 'node:assert/strict';
import {report as e330} from '../E330-peer-quality/metrics.mjs';
import {report} from './metrics.mjs';

function player(y=1200,weight=1) {
  const account=50*Math.round(y/50);
  const games=[25,19,40].map((n,i)=>{
    const adverse=[0,3,1][i], sign=[1,-1,0][i];
    const tactics={n,adverse,rate:adverse/n,realized:i===1?1:0,mate:i===0?1:0,missed:0,offered:i===1?1:0};
    const s={account,shipped:account,fiveSoft:account+(i===2?0:300),fresh:account-50*sign,
      rms:account+300*sign,worst:account+100*sign,blend:account-300*sign,minimum:20};
    return {n,tactics,result:1,actual:s,fixed:{...s}};
  });
  return {y,weight,games};
}
const panel=()=>Array.from({length:500},(_,i)=>player(i%2?1150:1600));

test('RMS passes despite a reversed blend, including actual, fixed, tails and swing checks',()=>{
  const rows=panel();
  // Make blend's long-game swings and triple statistics differ as well.
  for (const p of rows) for (const mode of ['actual','fixed']) p.games[2][mode].blend+=300;
  const before=structuredClone(rows);
  const {primary,groups}=report(rows), old=e330(rows);
  assert.deepEqual(rows,before);
  assert.equal(primary.method,'rms');
  assert.equal(primary.reference,'fiveSoft');
  assert.equal(primary.decision,'follow up');
  assert.equal(primary.checks.lowerLimit.value,.5);
  assert.equal(primary.checks.fixedGain.value,.5);
  assert.equal(primary.checks.exceptionalFlags.value,.5);
  assert.equal(primary.checks.longSwing.value,0);
  assert.equal(primary.generalChecks.longSwing.value,0);
  assert.equal(old.primary.decision,'failed screen');
  assert.equal(old.primary.checks.longSwing.value,1);
  // All original labels and values survive the internal slot exchange.
  for (const [k,g] of Object.entries(groups)) {
    assert.deepEqual(g.bins,old.groups[k].bins);
    for (const which of ['all','same','exceptional','mate','material']) {
      for (const mode of ['actual','fixed']) {
        const view=g[which][mode];
        assert.deepEqual(view.ranks,old.groups[k][which][mode].ranks);
        assert.equal(view.gain.point,view.ranks.rms.vsFiveSoft);
      }
    }
  }
  for (const cohort of ['all','same','exceptional']) for (const mode of ['actual','fixed']) {
    const {paired,ranks}=groups.under2000[cohort][mode];
    assert.equal(ranks.rms.wins,500);
    assert.equal(ranks.blend.losses,500);
    assert.deepEqual(paired.fiveSoft,{point:.5,lower:.5,upper:.5,n:500,better:500,tied:0,worse:0,repaired:0,reversed:0});
    assert.deepEqual(paired.shipped,paired.fiveSoft);
    assert.deepEqual(paired.fresh,{point:1,lower:1,upper:1,n:500,better:500,tied:0,worse:0,repaired:500,reversed:0});
  }
});

test('blend cannot rescue a failing RMS primary',()=>{
  const rows=panel();
  for (const p of rows) for (const game of p.games) for (const s of [game.actual,game.fixed]) {
    [s.rms,s.blend]=[s.blend,s.rms];
  }
  const {primary,groups}=report(rows);
  assert.equal(e330(rows).primary.decision,'follow up');
  assert.equal(primary.decision,'failed screen');
  assert.equal(primary.checks.currentGain.value,-.5);
  assert.equal(primary.checks.exceptionalFlags.value,-.5);
  assert.equal(primary.checks.midLowGain.value,-.5);
  assert.equal(primary.checks.midHighGain.value,-.5);
  assert.equal(groups.under2000.all.actual.ranks.blend.wins,500);
  assert.equal(groups.under2000.all.actual.ranks.rms.wins,0);
});

test('paired changes distinguish partial and complete reversals from equal credit',()=>{
  const rows=Array.from({length:5},()=>player());
  // Against shipped, the rows go win→loss, tie→loss, tie→win, tie→tie, loss→win.
  for (const p of rows.slice(0,2)) for (const {actual:s} of p.games) s.rms=s.blend;
  for (const {actual:s} of rows[0].games) s.shipped=s.worst;
  for (const {actual:s} of rows[3].games) s.rms=s.account;
  for (const {actual:s} of rows[4].games) s.shipped=s.blend;
  const {all}=report(rows).groups.under2000;
  const a=all.actual.paired.shipped;
  assert.equal(a.n,5);
  assert.deepEqual([a.better,a.tied,a.worse,a.repaired,a.reversed],[2,1,2,1,1]);
  assert.equal(a.point,0);
  assert(a.lower<0 && a.upper>0);
  assert.equal(all.fixed.paired.shipped.point,.5);
  assert.equal(all.actual.paired.fresh.point,.5);
});

test('support, same-result and exceptional denominators are paired before testing',()=>{
  const rows=Array.from({length:6},()=>player());
  rows[0].games[1].actual=null;
  rows[1].games[0].fixed.minimum=19;
  rows[2].games[1].result=0;
  rows[3].games[0].tactics.adverse=1;
  rows[3].games[0].tactics.rate=1/25;
  rows[3].games[2].tactics.adverse=2;
  rows[3].games[2].tactics.rate=2/40;
  rows[4].games[2].fixed=null; // outside this player's selected pair
  const {primary,groups:{under2000:u}}=report(rows);
  assert.equal(primary.decision,'unresolved');
  assert.equal(u.all.eligible.n,6);
  assert.equal(u.all.missingActual,1);
  assert.equal(u.all.missingFixed,1);
  assert.equal(u.all.supported.n,4);
  assert.equal(u.all.actual.paired.fresh.n,4);
  assert.equal(u.same.eligible.n,5);
  assert.equal(u.same.fixed.paired.shipped.n,3);
  assert.equal(u.exceptional.eligible.n,5);
  assert.equal(u.exceptional.actual.paired.fiveSoft.n,3);
});

test('only below-800 supplements enter the expanded band, and 2000 is outside the primary',()=>{
  const a=player(799),b=player(800),extra=player(750,0),high=player(2000);
  for (const {actual:s} of extra.games) s.rms=s.blend;
  const {groups,primary}=report([a,b,extra,high]);
  const clean=report([a,b]);
  assert.deepEqual(primary.checks,clean.primary.checks);
  assert.deepEqual(groups.under2000,clean.groups.under2000);
  assert.equal(groups.general.players.n,3);
  assert.equal(groups.below.players.n,2);
  assert.equal(groups.below.all.actual.ranks.rms.agreement,.5);
  assert.equal(groups.generalBelow.all.actual.ranks.rms.agreement,1);
  assert.equal(groups.under2000.all.actual.paired.shipped.n,2);
  // E324 suppresses bounds if any contributing stratum is a singleton.
  assert.equal(groups.under2000.all.fixed.paired.fresh.lower,null);
  assert.throws(()=>report([a,player(800,0)]));
  assert.throws(()=>report([a,player(1200,1.1)]));
  assert.throws(()=>report([extra]));
});

test('absent comparisons retain explicit zero counts and null gains',()=>{
  const a=player();
  for (const g of a.games) {g.tactics.adverse=0;g.tactics.rate=0}
  const {primary,groups}=report([a]);
  assert.equal(primary.decision,'unresolved');
  assert.deepEqual(groups.under2000.all.actual.paired.fresh,{
    n:0,point:null,lower:null,upper:null,better:0,tied:0,worse:0,repaired:0,reversed:0
  });
});
