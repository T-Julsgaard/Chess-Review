import test from 'node:test';
import assert from 'node:assert/strict';
import {audit} from './design.mjs';

const row = (y, args = {}) => ({y, base: y + 100, plain: y + 50, rich: y + 25,
  weight: 1, p800: 0, p1000: 0, ...args});
const near = (x, y) => assert(Math.abs(x - y) < 1e-10, x + ' != ' + y);

test('general probabilities use design weights, never targeted supplemental cases', () => {
  const general = [row(700, {p800: .5, p1000: 1}), row(800, {p800: .1, p1000: .5}),
    row(1000, {weight: 3, p800: .2, p1000: .5}), row(1400, {weight: 5, p800: .5, p1000: .5})];
  const extra = row(799, {weight: 0, base: 2599, p800: 1, p1000: 1});
  const result = audit([...general, extra]);
  const {general: g, below, lower, midLow, midHigh} = result.groups;
  assert.deepEqual(g, audit(general).groups.general);
  assert.equal(extra.weight, 0);
  assert.deepEqual([below.n, lower.n, midLow.n, midHigh.n], [2,1,1,1]);
  assert.equal(result.generalBelow.n, 1);
  assert.equal(result.supplementBelow.n, 1);
  assert.equal(below.base.mae, 950);
  assert.equal(g.n, 4);
  assert.equal(g.weighted, 10);
  near(g.effective, 100 / 36);
  const event = g.alerts[800], strict = event.cuts[.5];
  near(event.brier, (.25 + .01 + .04 * 3 + .25 * 5) / 10);
  near(event.prevalence, .1);
  near(strict.precision, 1 / 6);
  near(strict.fpr, 5 / 9);
  assert.equal(strict.recall, 1);
  assert.deepEqual([strict.flags.n, strict.flags.weighted], [2, 6]);
  near(event.cuts[.2].precision, 1 / 9);
  near(g.alerts[1000].cuts[.5].precision, .2);
  assert.equal(event.reliability.reduce((n, v) => n + v.n, 0), 4);
  assert(!('precision' in below.alerts[800].cuts[.5]));
  assert(!('precision' in result.generalBelow.alerts[800].cuts[.5]));
});

test('already low includes ties on both grids, help and harm use the real target', () => {
  const rows = [
    row(1010, {base: 1010, plain: 950, rich: 900, weight: 3}),
    row(1010, {base: 1014, plain: 1002, rich: 970, weight: 3}),
    row(1550, {base: 1540, plain: 1500, rich: 1535, weight: 4})
  ];
  const {rich, plain, richVsPlain} = audit(rows).groups.general;
  assert.equal(rich.raw.sampled.further, 2);
  assert.equal(rich.shown.sampled.further, 2);
  assert.equal(rich.shown.sampled.alreadyLow, 3);
  assert.equal(rich.raw.weighted.further, 7);
  assert.equal(rich.shown.weighted.further, 6);
  assert.equal(rich.raw.sampled.hurt100, 1);
  assert.equal(rich.shown.sampled.hurt, 2);
  assert.equal(plain.raw.sampled.crossed, 1);
  assert.equal(richVsPlain.raw.sampled.helped, 1);
  near(rich.shownMae, (3 * 110 + 3 * 60) / 10);
});

test('paired gains use fixed stratum sizes and isolate rich from plain', () => {
  const rows = [700, 701, 1800, 2499].map(y => y < 800 ? row(y) :
    row(y, {weight: 5, rich: y + 110}));
  const g = audit(rows).groups.general;
  assert.deepEqual(g.plain.gain, {gain: 50, lower: 50, upper: 50});
  for (const k of ['gain','lower','upper']) {
    near(g.rich.gain[k], (2 * 75 - 10 * 10) / 12);
    near(g.richVsPlain.gain[k], g.rich.gain[k] - g.plain.gain[k]);
  }
  rows[0].rich = 705;
  const varied = audit(rows);
  assert.deepEqual(varied, audit(rows));
  assert(varied.groups.general.rich.gain.lower < varied.groups.general.rich.gain.upper);
  near(varied.groups.general.richVsPlain.gain.gain, varied.groups.general.plain.mae - varied.groups.general.rich.mae);
});

test('empty rates, absent bands, tiny samples and crossing probabilities stay visible', () => {
  const {general, below, upper} = audit([row(1800, {p800: .1})]).groups;
  assert.equal(general.alerts[800].cuts[.5].precision, null);
  assert.equal(general.alerts[800].cuts[.5].recall, null);
  assert.equal(general.alerts[800].cuts[.5].fpr, 0);
  assert.equal(general.crossings, 1);
  assert.equal(below.n, 0);
  assert.equal(below.plain.mae, null);
  assert.equal(below.rich.gain.gain, null);
  assert.equal(upper.rich.gain.lower, null);
  assert.equal(upper.rich.gain.upper, null);
  assert.equal(upper.rich.gain.gain, 75);
});

test('invalid sampling weights or predictions reject the audit', () => {
  for (const invalid of [row(780, {weight: 3}), row(800, {weight: 0}),
    row(1200, {weight: .5}), row(1000, {p1000: NaN}), row(1200, {p800: 1.1}),
    row(2500), row(800, {plain: Infinity})]) assert.throws(() => audit([row(710), invalid]));
  assert.throws(() => audit([row(1000), row(1399, {weight: 2})]));
  assert.throws(() => audit([row(710, {weight: 0})]));
});
