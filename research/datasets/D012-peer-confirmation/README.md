# D012 · Focal beginner games

2026-12-30. [Plan](../../experiments/E292-peer-confirmation/plan.md)
and [manifest](manifest.json). Derived from the same 60 D001 CC0
Lichess blitz frames, June–August 2026. No new acquisition.
[Admission](admission.json). Excluded 60,096 accounts and 35,986 games
through D011. Scanned 862,250 complete records. Counts of invalid
games and overlaps refer to visited candidates.

Choose the focal color by hash before checking its individual rating.
250 games below 800, 250 at 800–999. Both sides searched. 1,000
disjoint accounts. Use one focal side per game for the primary test.
Use the pinned snapshot and guarded D006 cache. Reuse compatible
history and restriction matches only.

```powershell
$study = 'research/experiments/E292-peer-confirmation'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
# Wait for the paused checkpoint and exit before powering off.
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Keep one controller. A saved status may outlive it. Resume checks
completed games and repeats unfinished games. Preserve registered
inventories.

## Consumption

[Search inventory](test-scores.json) frozen at `053aaf97`. The 12-game
pilot per build projected 7.32 minutes and 8,114,643 bytes. Actual
collection including admission, cache checks and final verification
took 823 seconds. Each build covered 30,210 plies at 20,000 nodes with
single-threaded cold resets, full histories and exact restrictions.
Up to 12 concurrent workers. Total 91,718 new calls, 9,637 hits,
8,127,582 checkpoint bytes and 728,675 compressed observation bytes.
Per-game hashes and restart data under `research/runs/E292/search/`.
Do not rerun searches for compatible comparisons. Use the
[guarded reader](../../experiments/E292-peer-confirmation/study.mjs).

E292 has consumed the 500 games for confirmation. No further tuning
or independent confirmation on these players. See the
[study report](../../experiments/E292-peer-confirmation/RESULT.md).
