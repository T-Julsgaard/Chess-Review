import assert from 'node:assert/strict';

export const lengths = [1, 3, 5, 6];
const avg = (rows, get) => rows.reduce((a, x) => a + get(x), 0) / rows.length;
const count = (rows, filter) => rows.filter(filter).length;
const rounded = x => Math.round(x * 1e6) / 1e6;
const mapKeys = (keys, fn) => Object.fromEntries(keys.map(k => [k, fn(k)]));
const stratum = y => y < 800 ? 'below' : y < 1000 ? 'lower' : y < 1400 ? 'midLow' : y < 1800 ? 'midHigh' : 'upper';

export function prefix(series, length) {
  assert(lengths.includes(length) && series.length >= length);
  const x = series.slice(0, length).map(game => game.plain);
  assert(x.every(Number.isFinite));
  const estimate = avg(x, v => v);
  const spread = Math.sqrt(avg(x, v => (v - estimate) ** 2));
  return {estimate, spread};
}

export function partition(rows, outer) {
  const fit = [], calibrate = [], evaluate = [];
  assert(Number.isInteger(outer) && outer >= 0 && outer < 5);
  for (const [i, row] of rows.entries()) {
    assert(Number.isInteger(row.fold) && row.fold >= 0 && row.fold < 5);
    if (row.fold === outer) evaluate.push(i);
    else if (row.sample === 'general') {
      if (row.fold === (outer + 1) % 5) calibrate.push(i);
      else fit.push(i);
    }
  }
  return {fit, calibrate, evaluate};
}

// Estimate event frequency in the training neighbourhood only. JS stable sort
// preserves the fixed panel order for ties. Never pass the query outcome.
function neighbourhood(fit, {estimate, spread}) {
  const distances = fit.map(x => ({
    distance: ((estimate - x.estimate) / 300) ** 2 + ((spread - x.spread) / 150) ** 2,
    hit: x.hit
  }));
  distances.sort((a, b) => a.distance - b.distance);
  const hits = count(distances.slice(0, 100), x => x.hit);
  return hits < 50 ? 0 : hits < 60 ? 1 : hits < 70 ? 2 : 3;
}

const rate = rows => (count(rows, x => x.hit) + 1) / (rows.length + 2);

export function crossfit(rows, length) {
  const observations = rows.map(({series, target}) => {
    assert(Number.isFinite(target));
    const x = prefix(series, length);
    const error = x.estimate - target;
    return {...x, error, hit: Math.abs(error) <= 200};
  });
  const result = Array(rows.length).fill(null), rotations = [];
  for (let fold = 0; fold < 5; fold++) {
    const ids = partition(rows, fold);
    assert(ids.fit.length >= 100 && ids.calibrate.length >= 30 && ids.evaluate.length);
    const fit = ids.fit.map(i => observations[i]);
    const calibration = ids.calibrate.map(i => observations[i]);
    const base = rate(calibration);
    const bins = [[], [], [], []];
    for (const x of calibration) bins[neighbourhood(fit, x)].push(x);
    rotations.push({fold, fit: fit.length, calibration: calibration.length,
      evaluate: ids.evaluate.length, bins: bins.map(b => b.length)});
    for (const i of ids.evaluate) {
      assert.equal(result[i], null);
      const x = observations[i];
      const bin = bins[neighbourhood(fit, x)];
      const fallback = bin.length < 30;
      const probability = fallback ? base : rate(bin);
      result[i] = {...x, probability, base, fallback, issued: !fallback && probability >= .70};
    }
  }
  assert(result.every(Boolean));
  return {result, rotations};
}

function accuracy(a) {
  if (!a.length) return {n: 0};
  return {n: a.length, hits: count(a, x => x.hit), coverage: rounded(avg(a, x => +x.hit)),
    predicted: rounded(avg(a, x => x.probability)),
    mae: rounded(avg(a, x => Math.abs(x.error))), bias: rounded(avg(a, x => x.error)),
    tooHigh: count(a, x => x.error > 200), tooLow: count(a, x => x.error < -200)};
}

// Fixed estimates, paired resampling by player. Confidence probabilities
// share fitted folds so we do not bootstrap them as independent predictions.
function gain(a, b) {
  const d = a.map((x, i) => Math.abs(x.error) - Math.abs(b[i].error));
  let seed = 319;
  const draws = new Float64Array(10000);
  for (let i = 0; i < draws.length; i++) {
    let total = 0;
    for (let j = 0; j < d.length; j++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      total += d[Math.floor(seed / 4294967296 * d.length)];
    }
    draws[i] = total / d.length;
  }
  draws.sort();
  return {maeGain: rounded(avg(d, x => x)), interval95: [rounded(draws[250]), rounded(draws[9749])],
    helped: count(d, v => v > 0), hurt: count(d, v => v < 0),
    loweredAlreadyLow: count(a.map((x,i) => x.error <= 0 && b[i].error < x.error), Boolean)};
}

function describe(a) {
  const issued = a.filter(x => x.issued);
  const brier = k => avg(a, x => (x[k] - Number(x.hit)) ** 2);
  return {all: accuracy(a), issued: accuracy(issued), withheld: accuracy(a.filter(x => !x.issued)),
    issuedFraction: rounded(issued.length / a.length), fallbacks: count(a, x => x.fallback),
    brier: rounded(brier('probability')), unconditional: rounded(brier('base')),
    brierGain: rounded(brier('base') - brier('probability'))};
}

export function study(rows) {
  assert.equal(rows.length, 2215);
  for (const r of rows) {
    assert.equal(r.series.length, 6);
    assert.equal(r.start, stratum(r.target));
    assert(r.target > 0 && r.target < 2500);
  }
  const scores = mapKeys(lengths, n => crossfit(rows, n));
  const expected = {general: 1500, below: 57, lower: 284, midLow: 583, midHigh: 856, upper: 435};
  const groups = mapKeys(Object.keys(expected), group => {
    const matches = (_, i) => group === 'general' ? rows[i].sample === group : rows[i].start === group;
    const series = mapKeys(lengths, n => scores[n].result.filter(matches));
    assert.equal(series[1].length, expected[group]);
    return {accuracy: mapKeys(lengths, n => describe(series[n])),
      comparisons: mapKeys(['1-3', '3-5', '3-6', '5-6'], pair => {
        const [a, b] = pair.split('-');
        return gain(series[a], series[b]);
      })};
  });
  for (const [name, values] of Object.entries({general:[237.6,201.4,187.8], below:[461.4,442.4,435.0], lower:[373.8,359.7,352.7]})) {
    assert.deepEqual([1,3,6].map(n => Number(groups[name].accuracy[n].all.mae.toFixed(1))), values);
  }
  return {groups, rotations: mapKeys(lengths, n => scores[n].rotations)};
}
