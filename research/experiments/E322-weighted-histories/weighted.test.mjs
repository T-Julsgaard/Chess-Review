import test from 'node:test';
import assert from 'node:assert/strict';
import {fitMoves, estimate} from '../E282-rating-models/moves.mjs';
import {fitWeighted} from './weighted.mjs';

const settings = {kind: 'boost', rounds: 240, depth: 4, clock: false};
const example = (x, y, weight = 1) => ({rich: {x}, split: 'train', ratingTarget: y, weight});
const panel = n => Array.from({length: n}, (_, i) => ({
  ...example(i, 440 + i * 2 + i % 13 * 24 - (i % 7 === 0 ? 720 : 0)),
  rich: {span: (i * 13) % n, repeated: i % 5, tied: i % 5, fixed: .5}
}));
const near = (x, y) => assert(Math.abs(x - y) < 1e-10, x + ' != ' + y);

test('unit weights reproduce E282 exactly, including cut ties and all 240 trees', () => {
  for (const n of [1, 79, 80, 321, 512]) {
    const rows = panel(n), model = fitWeighted(rows);
    const reference=fitMoves(rows, settings);
    assert.deepEqual(model, reference);
    assert.equal(JSON.stringify(model),JSON.stringify(reference));
    const replay = JSON.parse(JSON.stringify(model));
    for (const row of panel(17)) assert.equal(estimate(replay, row), estimate(model, row));
  }
});

test('zero mass cannot choose the feature schema, thresholds or predictions', () => {
  const rows = panel(205).map((r, i) => ({...r, weight: i % 2 ? .5 : 1}));
  const excluded = {...example(1, 9000, 0), rich: {ignored: 6}};
  const padded = [excluded, ...rows.flatMap(r => [r, {...r, ratingTarget: -500, weight: 0}])];
  assert.deepEqual(fitWeighted(padded), fitWeighted(rows));
});

test('fractional mass determines the median and preserves a split at 40 + 40', () => {
  const left = Array.from({length: 400}, () => example(0, 500, .1));
  const right = Array.from({length: 80}, () => example(1, 1500, .5));
  const model = fitWeighted([...left, ...right]);
  assert.equal(model.initial, 1000);
  assert.equal(model.trees[0].cut, 0);
  near(model.trees[0].left.value, -10);
  near(model.trees[0].right.value, 10);
  const insufficient = fitWeighted([...left.slice(1), ...right, example(1, 1500, 1)]);
  assert.equal(insufficient.initial, 1500);
  assert('value' in insufficient.trees[0]);
});

test('weighted cut positions agree with integer replication, including exact quantile boundaries', () => {
  // 128 units total. At 15/32 the weighted cut is 73, which is not
  // a candidate in the unweighted grid (multiples of four).
  const weighted = Array.from({length: 128}, (_, i) =>
    example(i, i <= 73 ? 500 : 1500, i < 64 ? .75 : 1.25));
  const copies = weighted.flatMap(r =>
    Array.from({length: 4 * r.weight}, () => ({...r, weight: .25})));
  const model = fitWeighted(weighted), expanded = fitWeighted(copies);
  assert.equal(model.initial, 1500);
  assert.equal(model.trees[0].cut, 73);
  assert.deepEqual(model.trees[0], expanded.trees[0]);
  const integer = weighted.map(r => ({...r, weight: 4 * r.weight}));
  const replicated = fitMoves(copies.map(r => ({...r, weight: 1})), settings);
  assert.deepEqual(fitWeighted(integer).trees[0], replicated.trees[0]);
});

test('first cumulative mass strictly above the requested quantile selects the cut', () => {
  const rows = Array.from({length: 256}, (_, i) => example(i, i <= 128 ? 800 : 1200, .5));
  const model = fitWeighted(rows);
  assert.equal(model.initial, 800);
  assert.equal(model.trees[0].cut, 128);
});

test('clip each residual before weighting and regularize with unnormalized support', () => {
  const rows = [example(0, 800), example(0, 950, .25), example(0, 2300, .5)];
  const model = fitWeighted(rows);
  assert.equal(model.initial, 800);
  near(model.trees[0].value, .05 * (150 * .25 + 250 * .5) / (1.75 + 10));
  assert.deepEqual(fitWeighted(rows), model);
});

test('invalid support, split, label, feature values and leaked inputs fail closed', () => {
  const r = example(2, 1140);
  assert.throws(() => fitWeighted([]));
  assert.throws(() => fitWeighted([{...r, weight: 0}]));
  for (const bad of [{weight: NaN}, {weight: Infinity}, {weight: -1}, {weight: undefined},
    {ratingTarget: NaN}, {split: 'test'}, {split: 'cal', weight: 0}, {rich: {x: Infinity}}, {rich: {}}]) {
    assert.throws(() => fitWeighted([r, {...r, ...bad}]));
  }
  for (const key of ['rating', 'opponent', 'result', 'weight', 'playerId']) {
    assert.throws(() => fitWeighted([{...r, rich: {[key]: 1}}]));
  }
});
