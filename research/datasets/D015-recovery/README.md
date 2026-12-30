# D015 · Recovery and history validation

2026-12-30. [E295](../../experiments/E295-recovery/plan.md)
uses 32 consecutive [approved July frames](../../experiments/E295-recovery/terms.md).
[Archive](acquisition.json), [admission](admission.json) and
[selection](manifest.json). Guarded D001/D002 snapshot at 8be6edde,
150,874,075 compressed bytes. Excludes 62,984 earlier accounts and
37,902 games through D014. 457,920 complete records scanned. See
manifest for skips. Invalid and overlap counts reflect candidate
visits while filling the quotas.

| Selection | Planned | Players | Games |
|---|---:|---:|---:|
| General, taken first | 120 | 120 | 360 |
| Additional below 800 | 80 | 75 | 225 |
| Additional 800–999 | 60 | 60 | 180 |
| Additional 1000–1399 | 60 | 60 | 180 |
| Additional 1400–1799 | 30 | 30 | 90 |
| Total | 350 | 345 | 1,035 |

1,380 accounts. The general sample can also include players in
these bands. Use the first eligible three games per player as
specified in the plan. No outcome filter or replacement. Held out
for E295 only. Now consumed. No tuning or further confirmation.

## Verification

[Both search archives](test-scores.json) frozen at `8014350f`.
20,000 nodes per query, full history, cold resets, exact restrictions
and 12 single-thread workers. 63,745 plies per build. Pilot of 12
games each projected 15.99 minutes search and 16,494,786 checkpoint
bytes. Full collection with admission, cache and final checks took
1,427 seconds. 188,253 new searches and 22,142 verified hits,
17,058,401 checkpoint bytes, 1,555,303 compressed observation bytes.
Use the [guarded reader](../../experiments/E295-recovery/study.mjs)
to verify compatible evidence. Both [test](../../experiments/E295-recovery/test.json)
and [replay](../../experiments/E295-recovery/replay.json) reproduced
the same result hash. No ongoing searches.

## Recovery

One controller at a time. From the repository root in PowerShell,
wait for paused status and controller exit before shutdown.

```powershell
$study = 'research/experiments/E295-recovery'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve D006 and D014 frame caches and research/runs/E295.
To restore missing July frames after permission and collect
checks use `node "$study/source.mjs" restore`. Restore verifies
original hashes. Do not overwrite registrations or observations.
See [results](../../experiments/E295-recovery/RESULT.md).
