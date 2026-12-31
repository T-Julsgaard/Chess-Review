import test from 'node:test';
import assert from 'node:assert/strict';
import {prefix, partition, crossfit} from './model.mjs';

const fixture = () => Array.from({length: 205}, (_, i) => ({
  fold: i % 5, sample: i < 200 ? 'general' : 'below',
  target: 1000, series: [{plain: 1100}, {plain: 1000}, {plain: 900}]
}));

test('only the requested prefix of clockless scores enters the estimate', () => {
  const x = [{plain: 1000, timed: 0}, {plain: 900}, {plain: 1100}, {plain: NaN}];
  assert.deepEqual(prefix(x, 1), {estimate: 1000, spread: 0});
  assert.deepEqual(prefix(x, 3), {estimate: 1000, spread: Math.sqrt(20000 / 3)});
  assert.throws(() => prefix(x, 2));
  assert.throws(() => prefix(x, 5));
  assert.throws(() => prefix(x.slice(1), 3));
});

test('each player evaluated exactly once, calibration rotates separately, no enrichment in fit or calibration', () => {
  const rows = fixture(), seen = [];
  for (let k = 0; k < 5; k++) {
    const {fit, calibrate, evaluate} = partition(rows, k);
    assert.deepEqual([fit.length, calibrate.length, evaluate.length], [120, 40, 41]);
    assert.equal(new Set([...fit, ...calibrate, ...evaluate]).size, 201);
    assert([...fit, ...calibrate].every(i => rows[i].sample === 'general'));
    assert(calibrate.every(i => rows[i].fold === (k + 1) % 5));
    assert(evaluate.every(i => rows[i].fold === k));
    seen.push(...evaluate);
  }
  assert.equal(new Set(seen).size, rows.length);
  rows[0].fold = 5;
  assert.throws(() => partition(rows, 1));
});

test('held-out and supplementary labels cannot leak into their confidence', () => {
  const rows = fixture();
  const prior = crossfit(rows, 1).result;
  for (const r of rows) if (r.fold === 0 || r.sample !== 'general') r.target = 1800;
  const after = crossfit(rows, 1).result;
  assert(prior[0].hit && !after[0].hit);
  assert.equal(after[0].probability, prior[0].probability);
  assert(after[0].issued);
  assert.equal(after[4].probability, 1/42); // fold 0 calibrates fold 4
  assert(!after[4].issued);
});

test('raw ±200 is inclusive, display rounding never changes membership', () => {
  const rows = fixture();
  for (const [i, x] of [900, 899.99, 1300, 1300.01].entries()) rows[i].target = x;
  const result = crossfit(rows, 1).result;
  assert.deepEqual(result.slice(0,4).map(x => x.hit), [true,false,true,false]);
  assert(result.slice(0,4).every(x => x.issued));
});

test('sparse bins always withhold even if unconditional probability is high', () => {
  const rows = fixture();
  for (const i of partition(rows, 0).fit.slice(0, 55)) {
    rows[i].series[0].plain = 1700;
  }
  rows[0].series[0].plain = 1700;
  const [x] = crossfit(rows, 1).result;
  assert(x.fallback && !x.issued && x.probability === x.base && x.base > .70);
});
