import assert from 'node:assert/strict';

// E282 histogram booster with unnormalized observation mass. The score
// units, shrinkage, minimum support, regularizer and tree format stay fixed.
// Compensate cumulative sums so repeated fractions do not move exact
// quantile boundaries or remove a child at the 40-unit support threshold.
function add(a, i, value, correction) {
  const x = value - correction[i], next = a[i] + x;
  correction[i] = (next - a[i]) - x;
  a[i] = next;
}
function mass(ids, weights) {
  let total = 0, correction = 0;
  for (const i of ids) {
    const x = weights[i] - correction, next = total + x;
    correction = (next - total) - x;
    total = next;
  }
  return total;
}

function ranks(values, weights, ids, total) {
  const sorted = ids.slice().sort((i, j) => values[i] - values[j]);
  const prefix = new Float64Array(sorted.length);
  let cumulative = 0, correction = 0;
  for (let j = 0; j < sorted.length; j++) {
    const x = weights[sorted[j]] - correction, next = cumulative + x;
    correction = (next - cumulative) - x;
    prefix[j] = cumulative = next;
  }
  // E282 selects zero-based floor(n*q), i.e. the first cumulative mass
  // strictly above q*total. Median averages both sides of an exact tie.
  return (q, inclusive = false) => {
    const target = q * total;
    const j = prefix.findIndex(v => inclusive ? v >= target : v > target);
    assert(j >= 0);
    return values[sorted[j]];
  };
}

function evaluate(node, row) {
  while (node.name) node = row[node.name] <= node.cut ? node.left : node.right;
  return node.value;
}

export function fitWeighted(rows) {
  assert(Array.isArray(rows) && rows.every(r => r.split === 'train' &&
    Number.isFinite(r.weight) && r.weight >= 0));
  const train = rows.filter(r => r.weight > 0);
  assert(train.length && train.every(r => Number.isFinite(r.ratingTarget)));
  const names = Object.keys(train[0].rich);
  assert(!names.some(k => !k || /rating|target|opponent|result|player|split|outcome|^weight$/i.test(k)));
  assert(train.every(r => names.every(k => Number.isFinite(r.rich[k]))));
  const settings = {kind: 'boost', rounds: 240, depth: 4, clock: false};
  const ids = train.map((_, i) => i), weights = train.map(r => r.weight);
  const target = train.map(r => r.ratingTarget), features = train.map(r => r.rich);
  const total = mass(ids, weights);
  assert(total > 0 && Number.isFinite(total));
  const rank = ranks(target, weights, ids, total);
  const initial = (rank(.5) + rank(.5, true)) / 2;
  assert(Number.isFinite(initial));
  const values = train.map(() => initial), errors = new Float64Array(train.length);
  const bins = names.map(name => {
    const data = features.map(r => r[name]), valueAt = ranks(data, weights, ids, total);
    const cuts = [...new Set(Array.from({length: 31}, (_, i) => valueAt((i + 1) / 32)))];
    const index = data.map(x => {
      const j = cuts.findIndex(c => x <= c);
      return j < 0 ? cuts.length : j;
    });
    return {name, cuts, index};
  });
  function split(subset, depth) {
    const size = mass(subset, weights), sum = subset.reduce((s, i) => s + errors[i], 0);
    const leaf = {value: .05 * sum / (size + 10)};
    assert(Number.isFinite(leaf.value));
    if (!depth || size < 80) return leaf;
    let choice, best = 0;
    for (const {name, cuts, index} of bins) {
      const counts = new Float64Array(cuts.length + 1);
      const corrections = new Float64Array(counts.length), sums = new Float64Array(counts.length);
      for (const i of subset) {
        const j = index[i];
        add(counts, j, weights[i], corrections);
        sums[j] += errors[i];
      }
      let left = 0, correction = 0, partial = 0;
      for (let j = 0; j < cuts.length; j++) {
        const x = counts[j] - correction, next = left + x;
        correction = (next - left) - x;
        left = next;
        partial += sums[j];
        const right = size - left;
        if (left < 40 || right < 40) continue;
        const gain = partial ** 2 / (left + 10) + (sum - partial) ** 2 / (right + 10) - sum ** 2 / (size + 10);
        if (gain > best) {
          best = gain;
          choice = {name, cut: cuts[j]};
        }
      }
    }
    if (!choice) return leaf;
    const {name, cut} = choice, left = [], right = [];
    for (const i of subset) (features[i][name] <= cut ? left : right).push(i);
    return {name, cut, left: split(left, depth - 1), right: split(right, depth - 1)};
  }
  const trees = [];
  for (let round = 0; round < settings.rounds; round++) {
    for (const i of ids) errors[i] = weights[i] * Math.max(-250, Math.min(250, target[i] - values[i]));
    const tree = split(ids, settings.depth);
    trees.push(tree);
    for (const i of ids) values[i] += evaluate(tree, features[i]);
  }
  return {source: 'rich', names, impute: {}, settings, initial, trees};
}
