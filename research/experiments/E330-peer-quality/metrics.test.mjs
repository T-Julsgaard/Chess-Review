import test from 'node:test';
import assert from 'node:assert/strict';
import {report} from './metrics.mjs';

// Each clean game is paired with game two. The smaller-swing display ties
// both high, the new rule moves the second low without adding a swing.
function player(y=1200,weight=1) {
  const account=50*Math.round(y/50);
  const games=[25,19,40].map((n,i)=>{
    const adverse=[0,3,1][i], sign=[1,-1,0][i];
    const tactics={n,adverse,rate:adverse/n,realized:i===1?1:0,mate:i===0?1:0,missed:0,offered:i===1?1:0};
    const scores={account,shipped:account,fiveSoft:account+(i===2?0:300),fresh:account,
      rms:account-300*sign,worst:account+250*sign,blend:account+300*sign,minimum:20};
    return {n,tactics,result:1,actual:scores,fixed:{...scores}};
  });
  return {y,weight,games};
}
const panel=(n=500)=>Array.from({length:n},(_,i)=>player(i%2?1150:1600));
const near=(x,y)=>assert(Math.abs(x-y)<1e-10);
const reverse=(p,mode='actual')=>{
  for (const { [mode]:s } of p.games) s.blend=s.rms;
};

test('primary method alone can clear the screen, with one contrast per eligible player',()=>{
  const {primary,groups}=report(panel());
  assert.equal(primary.decision,'follow up');
  assert.deepEqual(primary.failed,[]);
  assert.deepEqual(primary.missing,[]);
  const u=groups.under2000;
  assert.equal(u.players.n,500);
  assert.equal(u.bins.overall.supported,1500);
  for (const k of ['all','same','exceptional','material','mate']) {
    assert.equal(u[k].eligible.n,500);
    assert.deepEqual(u[k].actual.gain,{point:.5,lower:.5,upper:.5});
    assert.equal(u[k].fixed.ranks.blend.vsShipped,.5);
  }
  const {blend,rms,fiveSoft,worst}=u.all.actual.ranks;
  assert.equal(blend.wins,500);
  assert.equal(blend.cleanHigh,1);
  assert.equal(blend.worseLow,1);
  assert.equal(blend.combined,1);
  assert.equal(fiveSoft.ties,500);
  assert.equal(fiveSoft.combined,.5);
  assert.equal(rms.losses,500);
  assert.equal(rms.opposite,1); // opposite in both directions still counts once
  assert.equal(worst.combined,0);
  assert.equal(primary.checks.shortSwing.value,0);
});

test('weighting, first-game bands, strict support boundaries and isolated supplements',()=>{
  const a=player(799),b=player(1400,4),c=player(2000,3),extra=player(710,0);
  reverse(b);reverse(extra);
  const {groups,primary}=report([a,b,c,extra]);
  assert.equal(primary.decision,'unresolved');
  assert.equal(groups.general.players.weighted,8);
  assert.equal(groups.under2000.players.weighted,5);
  assert.equal(groups.below.players.n,2);
  assert.equal(groups.generalBelow.players.n,1);
  assert.equal(groups.high.players.n,1);
  assert.equal(groups.midHigh.players.n,1);
  assert.equal(groups.generalBelow.all.actual.ranks.blend.agreement,1);
  assert.equal(groups.below.all.actual.ranks.blend.agreement,.5);
  const all=groups.under2000.all;
  near(all.supported.effective,25/17);
  assert.equal(all.actual.ranks.blend.agreement,.2);
  assert.equal(all.actual.ranks.blend.opposite,.8);
  assert.equal(all.fixed.ranks.blend.agreement,1);
  assert.deepEqual(all.actual.gain,{point:-.3,lower:null,upper:null});
  assert(primary.missing.includes('lowerLimit'));
  assert.equal(groups.lower.all.actual.ranks.blend.agreement,null);
});

test('pair eligibility precedes support filtering, and mode comparisons use identical players',()=>{
  const a=player(1050,5),b=player(1550),c=player(850);
  a.games[1].actual=null;
  b.games[0].fixed.minimum=19.99;
  c.games[2].fixed=null;
  const g=report([a,b,c]).groups.general;
  assert.equal(g.complete.n,0);
  assert.equal(g.all.eligible.n,3);
  assert.equal(g.all.supported.n,1);
  assert.equal(g.all.missingActual,1);
  assert.equal(g.all.missingFixed,1);
  near(g.all.support,1/7);
  assert.equal(g.all.actual.ranks.blend.wins,g.all.fixed.ranks.blend.wins);
  assert.equal(g.bins.overall.actual.unsupported,1);
  assert.equal(g.bins.overall.fixed.unsupported,2);
  assert.equal(g.bins.overall.supported,6);
  assert.equal(g.bins.overall.actual.methods.shipped.identical,null);
});

test('length boundaries and triple ties use game-weighted denominators for complete triples',()=>{
  const a=player(),b=player(1500,2);
  for (const [i,n] of [10,20,39].entries()) {
    b.games[i].n=n;
    b.games[i].tactics.n=n;
    b.games[i].tactics.rate=b.games[i].tactics.adverse/n;
    b.games[i].actual.shipped+=i*50;
  }
  const {overall,short,medium,long}=report([a,b]).groups.general.bins;
  assert.deepEqual([short.n,medium.n,long.n],[2,3,1]);
  assert.deepEqual([short.weighted,medium.weighted,long.weighted],[3,5,1]);
  near(overall.actual.methods.shipped.identical,1/3);
  near(medium.actual.methods.shipped.identical,1/5);
  assert.equal(long.actual.methods.shipped.identical,1);
  near(overall.actual.methods.shipped.match,5/9);
  near(overall.actual.methods.blend.swing,2/3);
  assert.equal(short.actual.methods.worst.swing,0);
  assert.equal(overall.fixed.methods.shipped.identical,1);
});

test('same-result and exceptional checks may be missing, never replaced by easier pairs',()=>{
  const a=player();
  a.games[1].result=0;
  a.games[0].tactics.adverse=1;
  a.games[0].tactics.rate=1/25;
  a.games[2].tactics.adverse=2;
  a.games[2].tactics.rate=2/40;
  const {primary,groups}=report([a]);
  assert.equal(groups.general.all.supported.n,1);
  assert.equal(groups.general.same.eligible.n,0);
  assert.equal(groups.general.exceptional.support,null);
  assert(primary.missing.includes('sameGain'));
  assert(primary.missing.includes('exceptionalFlags'));
  assert.equal(primary.decision,'unresolved');
});

test('positive fixed-rating gain is mandatory even with perfect actual ordering',()=>{
  const rows=panel();
  for (const p of rows) reverse(p,'fixed');
  const {primary}=report(rows);
  assert.equal(primary.decision,'failed screen');
  assert.deepEqual(primary.failed,['fixedGain']);
});

test('two-point increase in one bin is allowed, larger swings alone can block follow-up',()=>{
  const rows=panel();
  for (const p of rows.slice(0,10)) p.games[2].actual.blend+=300;
  const first=report(rows).primary;
  assert.equal(first.decision,'follow up');
  assert(first.checks.longSwing.pass);
  rows[10].games[2].actual.blend+=300;
  const second=report(rows).primary;
  assert.equal(second.decision,'failed screen');
  assert.deepEqual(second.failed,['longSwing']);
});

test('unsupported data and invalid weights cannot pass as usable evidence',()=>{
  const invalid=player();
  invalid.games[1].actual.rms+=1;
  assert.throws(()=>report([invalid]));
  assert.throws(()=>report([player(800,0)]));
  assert.throws(()=>report([player(900,2)]));
  assert.throws(()=>report([player(1850,3),player(2200,7)]));
  assert.throws(()=>report([player(1200),player(1200,2)]));
  assert.throws(()=>report([player(740,0)]));
});

test('95 percent support is inclusive across all three required contrasts',()=>{
  const rows=panel(600);
  for (const p of rows.slice(0,30)) p.games[1].actual=null;
  assert.equal(report(rows).primary.decision,'follow up');
  rows[30].games[1].actual=null;
  const {primary}=report(rows);
  assert.equal(primary.decision,'unresolved');
  assert.deepEqual(primary.failed,['allSupport','sameSupport','exceptionalSupport']);
});

test('a positive overall gain cannot conceal a loss beyond two points within a middle band',()=>{
  const rows=panel();
  // 130 reversals and 120 wins against 250 E313 ties gives −.02 exactly.
  const middle=rows.filter(p=>p.y===1150);
  for (const p of middle.slice(0,130)) reverse(p);
  const first=report(rows).primary;
  assert.equal(first.decision,'follow up');
  near(first.checks.midLowGain.value,-.02);
  reverse(middle[130]);
  const second=report(rows).primary;
  assert.equal(second.decision,'failed screen');
  assert.deepEqual(second.failed,['midLowGain']);
});

test('an opposite tail flag on both sides counts once and the one-point limit is inclusive',()=>{
  const rows=panel();
  for (const p of rows) {
    p.games[0].actual.fiveSoft=p.y+250;
    p.games[1].actual.fiveSoft=p.y+250;
    p.games[1].actual.blend=p.y-250;
    p.games[0].actual.blend=p.y+250;
  }
  // Keep the correct flag gain positive without violating swing limits.
  for (const p of rows.slice(0,5)) reverse(p);
  for (const p of rows.slice(20,23)) p.games[0].actual.blend=p.y+300;
  const first=report(rows).primary;
  assert.equal(first.decision,'follow up');
  near(first.checks.opposite.value,.01);
  reverse(rows[5]);
  const second=report(rows).primary;
  assert.equal(second.decision,'failed screen');
  assert.deepEqual(second.failed,['opposite','exceptionalOpposite']);
});

test('current Peers and the exceptional flag benchmark require strict improvement',()=>{
  const rows=panel();
  for (const p of rows) for (const {actual:s} of p.games) {
    s.shipped=s.blend;
    s.blend=s.worst;
  }
  const {primary}=report(rows);
  assert.equal(primary.decision,'failed screen');
  assert.deepEqual(primary.failed,['currentGain','exceptionalFlags']);
});
