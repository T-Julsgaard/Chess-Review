# D013 · Three games per player

2026-12-30. [Plan](../../experiments/E293-strength-performance/plan.md)
and [manifest](manifest.json). Derived from 60 guarded CC0 Lichess
blitz frames, June–August 2026. [Admission](admission.json). No new
acquisition. Excluded 61,096 accounts and 36,486 games through D012.
862,250 complete records scanned. Candidate skips only count those
visited. Choose three games per player in chronological order, same
source month and time control with different opponents. No outcome
filter. Band defined by pre-first rating. All 972 accounts disjoint
outside their own group. 243 individuals, 729 games in total.

| Band | Target | Enrolled |
|---|---:|---:|
| Below 800 | 60 | 3 |
| 800–999 | 50 | 50 |
| 1000–1399 | 65 | 65 |
| 1400–1799 | 65 | 65 |
| 1800–2499 | 60 | 60 |

The below-800 stratum is unresolved. Do not top up with previously
seen players or relax the design after registration.

```powershell
$study = 'research/experiments/E293-strength-performance'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
# Wait for the paused checkpoint and exit before powering off.
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Only one controller. A saved status may outlive it. Resume checks
completed games and repeats unfinished games. Use the existing
guarded D006 cache. Preserve registered inventories.

## Consumption

[Observations](test-scores.json) frozen at `c6c7cf5e`. Piloted
12 games per build. Projected 7.55 minutes of search, 12,159,831
checkpoint bytes. Actual collection with admission, cache validation
and final checks took 1,050 seconds. 44,928 plies per build at
20,000 nodes, single-thread cold resets, exact restrictions and full
history. Up to 12 concurrent workers. Across both builds 131,685 new
searches and 15,789 hits, 12,056,418 checkpoint bytes and 1,104,622
compressed observation bytes. Per-game hashes and restart data under
`research/runs/E293/search/`. Compatible evidence should be reused
via the [study reader](../../experiments/E293-strength-performance/study.mjs).

Consumed by E293. Never tune on these groups or treat them as new
confirmation again. [Results and replay](../../experiments/E293-strength-performance/RESULT.md).
