import test from 'node:test';
import assert from 'node:assert/strict';
import {score,pairIndices,report,interval} from './metrics.mjs';

const visible = (percent, fiveSoft = 1250) => ({
  account:1250,shipped:1250,ending:1250,five:1250,fiveSoft,
  wdlPercent:55,percent,exact:percent/100,minimum:35
});
function player(y=1200, weight=1, good=65, bad=35) {
  const games = [good,bad,50].map((p,i) => {
    const adverse = [0,4,1][i];
    const tactics = {n:25,rate:adverse/25,adverse,realized:i===1?1:0,mate:i===0?1:0,missed:0,offered:i===1?1:0};
    return {tactics,result:1,actual:visible(p),fixed:visible(p)};
  });
  return {y,weight,games};
}

test('independent pairs use legal audit fields, chronological ties and same-result constraints', () => {
  const {games} = player();
  assert.deepEqual(pairIndices(games),{
    all:[0,1],same:[0,1],exceptional:[0,1],mate:[0,1],material:[0,1]
  });
  games[2].tactics = {...games[1].tactics};
  games[1].result = 0;
  games[0].actual = null;
  const chosen = pairIndices(games);
  assert.deepEqual(chosen.all,[0,1]);
  assert.equal(chosen.same,null);
  assert.deepEqual(chosen.material,[0,2]);
  for (const game of games) game.tactics.rate = .03;
  assert.equal(pairIndices(games).all,null);
});

test('same rated reference gives exact percentile, integer clamp, and no fallback on thin peer support', () => {
  const pool = (n,quality) => ({bandwidth:200,peers:Array.from({length:n},() => ({rating:1250,quality,weight:1}))});
  const reference = pool(100,50), models = {ending:reference,five:reference};
  const calibration = {context:{sf19:{model:reference}}};
  const moves = Array.from({length:10},() => ({eligible:true,quality:90,bestExpected:.6,played:.5,loss:.1}));
  const state = score(moves,1250,models,calibration);
  assert.equal(state.percent,99);
  assert.equal(state.wdlPercent,99);
  assert(state.exact > .995 && state.exact < 1);
  assert(state.fiveSoft < state.five);
  const low = score(moves,1250,{...models,five:pool(100,100)},calibration);
  assert.equal(low.percent,1);
  assert.equal(score(moves,1250,{...models,five:pool(10,50)},calibration),null);
  assert.throws(() => score(moves.slice(1),1250,models,calibration));
});

test('case weights restore the frame, supplements enter only the combined below group', () => {
  const a = player(750), extra = player(750,0,20,80), b = player(1400,4,20,80), c = player(2000,4);
  const result = report([a,extra,b,c]), baseline = report([a,b,c]);
  assert.deepEqual(result.primary,baseline.primary);
  assert.deepEqual(result.groups.general,baseline.groups.general);
  assert.equal(result.groups.below.players.n,2);
  assert.equal(result.groups.generalBelow.players.n,1);
  assert.equal(result.groups.high.players.n,1);
  assert.equal(result.groups.general.players.weighted,9);
  assert.equal(result.groups.under2000.players.weighted,5);
  assert.equal(result.primary.net.point,-.6);
  assert.equal(result.primary.net.lower,null);
  assert.equal(result.primary.decision,'unresolved');
  assert.equal(result.groups.under2000.all.actual.ranks.percent.agreement,.2);
  assert.throws(() => report([a,player(800,0)]));
  assert.throws(() => report([a,player(900,2)]));
});

test('visible ties, opposite flags, outright reversals and repairs stay distinct', () => {
  const a = player(1200,1,7,93), b = player(), c = player(1200,1,50,50);
  a.games[0].actual.fiveSoft = 1350;
  b.games[1].actual.fiveSoft = 1350;
  c.games[0].actual.exact = .504;
  const {actual,changed} = report([a,b,c]).groups.under2000.all;
  assert.equal(actual.ranks.percent.opposite,1/3);
  assert.equal(actual.ranks.percent.ties,1);
  assert.equal(actual.ranks.exact.ties,0);
  assert.equal(actual.matrix[2][0].n,1);
  assert.equal(actual.matrix[0][2].n,1);
  assert.equal(actual.matrix[1][1].n,1);
  assert.equal(actual.onShippedTies.n,3);
  assert.equal(actual.onSoftTies.n,1);
  assert.equal(changed.fiveSoft,2/3);
});

test('unsupported comparisons stay in the eligibility denominator', () => {
  const a = player(), b = player();
  a.games[1].fixed = null;
  const g = report([a,b]).groups.under2000;
  assert.equal(g.fixed.unsupported,1);
  assert.equal(g.actual.unsupported,0);
  assert.equal(g.all.eligible.n,2);
  assert.equal(g.all.supported.n,1);
  assert.equal(g.all.support,.5);
  assert.equal(g.complete.n,1);
  assert.equal(g.supportedGames,5);
  assert.equal(g.actual.sameAsAccount.fiveSoft,1);
});

test('paired bootstrap keeps player mass and available strata fixed', () => {
  const rows = [{band:'a',w:1,v:1},{band:'a',w:1,v:1},{band:'b',w:4,v:-1},{band:'b',w:4,v:-1}];
  const fn = r => r.v;
  assert.deepEqual(interval(rows,fn),{point:-.6,lower:-.6,upper:-.6});
  assert.equal(interval(rows.slice(1),fn).upper,null);
  rows[0].v = -1;
  assert.deepEqual(interval(rows,fn),interval(rows,fn));
  assert(interval(rows,fn).lower < interval(rows,fn).upper);
});

test('screen conditions fixed-rating robustness on actual ties even if those ties disappear', () => {
  const rows = Array.from({length:260},() => player());
  const clean = report(rows);
  assert.equal(clean.primary.decision,'follow up');
  assert.equal(clean.primary.net.point,1);
  assert.equal(clean.primary.gain.point,.5);
  for (const {games} of rows) games[0].fixed = visible(5,1400);
  const changed = report(rows);
  assert.equal(changed.groups.under2000.all.fixed.onSoftTies.n,0);
  assert.equal(changed.primary.fixed,-1);
  assert.equal(changed.primary.decision,'failed screen');
});
