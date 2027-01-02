// Fast integrity checks on the published aggregates, no private run inputs required.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const file = new URL('../../docs/benchmarks/2027-01-02-review-priority/results.json', import.meta.url);
const {summary, results, cpu} = JSON.parse(readFileSync(file, 'utf8'));

test('keep first-save Great counts separate from later Brilliant upgrades', () => {
  assert.equal(summary.games, 100);
  assert.equal(summary.great, 115);
  assert.equal(summary.deferredLost, summary.great);
  assert.equal(summary.awards, summary.lateChanges);
  assert.equal(summary.lateLost, 2);
  assert.equal(summary.lateAdded, 0);
  assert(summary.awards <= summary.offers);
});

test('the Advanced fill is charged to the complete-game sample', () => {
  assert.equal(summary.fullGames, 15);
  assert.equal(summary.criticalReady, 0);
  assert.equal(summary.criticalFilled, 2 * summary.fullGames);
  assert(summary.priorityRoots + summary.advancedAdditional <= summary.fullRoots);
  assert.deepEqual(summary.schedule.map(s => s.workers), [1, 2, 4]);
  for (const run of summary.schedule) {
    assert(run.minSaving > 0 && run.minSaving <= run.medianSaving);
    assert(Math.abs(run.medianWithAdvanced) < 0.02);
  }
});

test('compare like profiles, preserving the cost of navigation on a cache miss', () => {
  assert.equal(results.length, 20);
  for (const name of ['desktop', 'mid', 'low']) {
    for (const label of ['public', 'tactic']) {
      const match = mode => results.find(r => r.name === name && r.label === label && r.mode === mode);
      const full = match('full'), priority = match('priority'), deferred = match('deferred');
      assert.equal(priority.plies, full.plies);
      assert.equal(priority.primarySearches, full.primarySearches);
      assert.equal(priority.great, full.great);
      assert.equal(priority.laterGreat, priority.great);
      assert.equal(deferred.great, 0);
      assert(priority.readyMs < full.readyMs);
      assert(priority.initialAlternatives < full.initialAlternatives);
      assert(priority.misses && priority.medianMissMs > priority.repeatMs);
      assert.equal(full.misses, 0);
    }
  }
  assert.equal(cpu.length, 6);
  for (const name of ['desktop', 'low']) {
    const group = cpu.filter(c => c.name === name);
    assert.equal(new Set(group.map(c => c.mode)).size, 3);
    for (const c of group) assert(c.ready > 0 && c.after >= c.ready);
  }
});
