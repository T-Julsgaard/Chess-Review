# D014 · Repeat beginners from contiguous August frames

2026-12-30. [E294 protocol](../../experiments/E294-decisive-mistakes/plan.md).
[Permission](../../experiments/E294-decisive-mistakes/terms.md),
[acquisition](acquisition.json), [admission](admission.json) and
[selection](manifest.json). Guarded D001/D002 snapshot at 8be6edde,
24 new contiguous CC0 Lichess frames, 113,391,317 compressed bytes.
Excludes 62,068 earlier accounts and 37,215 games through D013.
343,825 complete candidate records. The manifest tracks exclusions,
with invalid and overlap skips counted during quota filling.

| Starting rating | Planned players | Enrolled | Games |
|---|---:|---:|---:|
| Below 800 | 120 | 59 | 177 |
| 800–999 | 70 | 70 | 210 |
| 1000–1399 | 60 | 60 | 180 |
| 1400–1799 | 40 | 40 | 120 |
| Total | 290 | 229 | 687 |

916 unique accounts. First three eligible games per selected player.
No selection by result. Keep the below-800 shortfall. No extra draws.
Consumed by E294. Do not train or tune on these groups or use
them as fresh confirmation in another study.

## Search and scoring

[Both score archives](test-scores.json) frozen at `0247c394`.
Same 41,204 plies per build at 20,000 nodes, full history, cold
resets, exact restrictions and up to 12 concurrent search workers.
12 games per build in the pilot. Projection 12.64 minutes of
search and 10,466,556 checkpoint bytes. Full collection including
input, cache and final checks took 1,020 seconds. 122,722 new
searches and 14,455 verified hits. 11,113,601 bytes of checkpoints
and 1,005,392 compressed observation bytes. Reuse compatible
observations through the [guarded reader](../../experiments/E294-decisive-mistakes/study.mjs).
The [test](../../experiments/E294-decisive-mistakes/test.json) and
[replay](../../experiments/E294-decisive-mistakes/replay.json)
matched, including the 63 local blinded review blocks. No ratings
from human reviewers were collected.

## Recovery

One controller at a time. From the repository root in PowerShell,
wait for paused status and controller exit before shutdown.

```powershell
$study = 'research/experiments/E294-decisive-mistakes'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Keep the D006 cache and research/runs/E294. If frames are missing,
after permission and collect checks use `node "$study/source.mjs" restore`.
It verifies original ranges and digests before reuse. Do not overwrite
registration or observations. See the [result](../../experiments/E294-decisive-mistakes/RESULT.md).
