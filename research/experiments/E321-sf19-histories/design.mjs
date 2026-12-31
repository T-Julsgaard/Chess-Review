import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

const bands = ['below', 'lower', 'midLow', 'midHigh', 'upper'];
const band = y => bands[[800, 1000, 1400, 1800].filter(t => y >= t).length];
const comparisons = {plain: ['plain', 'base'], rich: ['rich', 'base'], richVsPlain: ['rich', 'plain']};
const each = (keys, fn) => Object.fromEntries(keys.map(k => [k, fn(k)]));
const sum = (rows, fn) => rows.reduce((acc, r) => acc + fn(r), 0);
const total = a => sum(a, r => r.weight);
const ratio = (x, y) => y ? x / y : null;
const mean = (a, fn) => ratio(sum(a, r => r.weight * fn(r)), total(a));
const sizes = a => {
  const weighted = total(a);
  return {n: a.length, weighted, effective: ratio(weighted ** 2, sum(a, r => r.weight ** 2)) ?? 0};
};

function estimate(rows, key) {
  return {
    mae: mean(rows, r => Math.abs(r[key] - r.y)),
    bias: mean(rows, r => r[key] - r.y),
    shownMae: mean(rows, r => Math.abs(display(r[key]) - r.y))
  };
}

// A displayed comparison tests both the old estimate and target rounded
// to the same 50-point grid, including ties. MAE still uses the real target.
function effects(rows, [next, previous], transform) {
  const values = rows.map(r => {
    const a = transform(r[previous]), b = transform(r[next]);
    const alreadyLow = a <= transform(r.y);
    const difference = Math.abs(b - r.y) - Math.abs(a - r.y);
    return {weight: r.weight, alreadyLow, cuts: b < a, further: alreadyLow && b < a,
      helped: difference < 0, hurt: difference > 0, hurt100: difference >= 100,
      crossed: a > transform(r.y) && b < transform(r.y)};
  });
  const keys = ['alreadyLow', 'cuts', 'further', 'helped', 'hurt', 'hurt100', 'crossed'];
  return {
    sampled: each(keys, k => values.filter(v => v[k]).length),
    weighted: each(keys, k => total(values.filter(v => v[k])))
  };
}

function event(rows, threshold, general) {
  const p = r => r['p' + threshold], positive = r => r.y < threshold;
  const yes = rows.filter(positive), no = rows.filter(r => !positive(r));
  const result = {
    positives: sizes(yes), negatives: sizes(no),
    prevalence: ratio(total(yes), total(rows)), predicted: mean(rows, p),
    brier: mean(rows, r => (p(r) - Number(positive(r))) ** 2),
    cuts: each([.5, .2], cut => {
      const flags = rows.filter(r => p(r) >= cut), hits = flags.filter(positive);
      const misses = flags.filter(r => !positive(r));
      return {
        flags: sizes(flags), truePositive: sizes(hits), falsePositive: sizes(misses),
        frequency: ratio(total(flags), total(rows)),
        recall: ratio(total(hits), total(yes)), fpr: ratio(total(misses), total(no)),
        ...(general ? {precision: ratio(total(hits), total(flags))} : {})
      };
    })
  };
  if (general) {
    // Fixed bins expose thin tails even when overall Brier looks small.
    result.reliability = [];
    for (let bin = 0; bin < 10; bin++) {
      const a = rows.filter(r => Math.min(9, Math.floor(10 * p(r))) === bin);
      if (a.length) result.reliability.push({bin, ...sizes(a), predicted: mean(a, p),
        actual: mean(a, r => Number(positive(r))), hits: a.filter(positive).length});
    }
  }
  return result;
}

const repetitions = 5000, seed = 321;
// Resample players even in census strata. This describes player variation
// at the fixed observed mix, not sampling error for a known finite frame.
// All three comparisons use exactly the same player draws.
function gains(rows, strata) {
  const keys = Object.keys(comparisons);
  const samples = each(keys, () => new Float64Array(repetitions));
  const supported = strata.length > 0 && strata.every(a => a.length >= 2);
  if (supported) {
    let state = seed;
    for (const stratum of strata) {
      // Strata have a constant design weight. A supplemental stratum
      // participates at unit weight only in the separate below-band audit.
      const values = stratum.map(r => {
        const err = k => Math.abs(r[k] - r.y);
        return [(err('base') - err('plain')) * r.weight, (err('base') - err('rich')) * r.weight];
      });
      for (let b = 0; b < repetitions; b++) {
        let plain = 0, rich = 0;
        for (let j = 0; j < values.length; j++) {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
          const pair = values[Math.floor(state / 4294967296 * values.length)];
          plain += pair[0];
          rich += pair[1];
        }
        samples.plain[b] += plain;
        samples.rich[b] += rich;
        samples.richVsPlain[b] += rich - plain;
      }
    }
  }
  const weight = total(rows);
  return each(keys, key => {
    const [next, previous] = comparisons[key];
    const gain = mean(rows, r => Math.abs(r[previous] - r.y) - Math.abs(r[next] - r.y));
    if (!supported) return {gain, lower: null, upper: null};
    const sorted = samples[key].sort(), i = Math.floor(repetitions * .025);
    return {gain, lower: sorted[i] / weight, upper: sorted[repetitions - 1 - i] / weight};
  });
}

function describe(strata, general = false) {
  const rows = strata.flat(), intervals = gains(rows, strata.filter(a => a.length));
  const result = {...sizes(rows), base: estimate(rows, 'base'),
    alerts: each([800, 1000], t => event(rows, t, general)),
    crossings: rows.filter(r => r.p800 > r.p1000).length};
  for (const [k, pair] of Object.entries(comparisons)) {
    result[k] = {...(k === 'richVsPlain' ? {} : estimate(rows, k)),
      gain: intervals[k], raw: effects(rows, pair, Number), shown: effects(rows, pair, display)};
  }
  return result;
}

// One row per distinct held-out player. No label, design weight or group
// membership is used by a predictor. Validate design before computing stats.
export function audit(rows) {
  assert(Array.isArray(rows) && rows.length);
  const strata = each(bands, () => []), supplement = [];
  for (const r of rows) {
    for (const k of ['y','base','plain','rich','weight','p800','p1000']) assert(Number.isFinite(r[k]), k);
    assert(r.y > 0 && r.y < 2500);
    assert([r.p800, r.p1000].every(p => p >= 0 && p <= 1));
    if (r.weight === 0) {
      assert(r.y < 800, 'Only below-800 supplements may have zero weight');
      supplement.push({...r, weight: 1});
      continue;
    }
    assert(r.weight >= 1 && (r.y >= 1000 || r.weight === 1), 'Invalid census or sample weight');
    const a = strata[band(r.y)];
    assert(!a.length || a[0].weight === r.weight, 'Design weights must be constant within band');
    a.push(r);
  }
  const general = Object.values(strata);
  assert(general.some(a => a.length), 'Missing general frame');
  const groups = {general: describe(general, true),
    ...each(bands, k => describe(k === 'below' ? [strata.below, supplement] : [strata[k]]))};
  return {groups, generalBelow: describe([strata.below]), supplementBelow: describe([supplement]),
    bootstrap: {seed, repetitions, unit: 'player', stratified: true, descriptive: true}};
}
