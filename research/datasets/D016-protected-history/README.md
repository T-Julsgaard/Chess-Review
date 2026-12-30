# D016 · Protection against lowering already-low estimates

2026-12-30. [E296 protocol](../../experiments/E296-protect-strength/plan.md)
using 36 consecutive [June frames](../../experiments/E296-protect-strength/terms.md).
[Archive](acquisition.json), [admission](admission.json) and
[selection](manifest.json). Guarded D001/D002 snapshot. 169,749,266
compressed bytes. Excludes 64,364 earlier accounts and 38,937 games
through D015. Scanned 516,248 records in 261 seconds at
`16168c1c`. Invalid and overlap skips count candidate visits.
All targets met. Each group uses four accounts, 3,920 distinct
accounts in total.

| Selection | Players | Games |
|---|---:|---:|
| Calibration, taken first | 600 | 1,800 |
| General test | 200 | 600 |
| Additional below 800 | 70 | 210 |
| Additional 800–999 | 50 | 150 |
| Additional 1000–1399 | 40 | 120 |
| Additional 1400–1799 | 20 | 60 |
| Test total | 380 | 1,140 |

General players can also contribute to band results. No tuning
on the test panel. Only test games receive fresh engine searches.

## Frozen observations

[Both builds](test-scores.json) frozen at `9d3dc660`. Stockfish 19
and 18, 20,000 nodes per query, cold resets, full histories,
exact move restrictions, 12 single-thread workers. 72,119 plies
each. The first 12 games per build projected 18.38 minutes of
search and 19,685,559 checkpoint bytes. Full collection including
admission, cache and final checks took 1,596 seconds. There were
212,216 new searches and 25,120 verified hits. Checkpoints used
19,178,622 bytes and frozen compressed observations 1,745,858 bytes.

[E296 findings](../../experiments/E296-protect-strength/RESULT.md)
and [guarded scoring](../../experiments/E296-protect-strength/study.mjs).
Calibration and test both reproduced. D016 is consumed. No tuning
or further independent confirmation on these games.

## Recovery

One controller at a time. From the repository root in PowerShell,
wait for paused status and controller exit before shutdown.

```powershell
$study = 'research/experiments/E296-protect-strength'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve D006, D014 and D015 frame caches and research/runs/E296.
To restore missing June frames after permission and collect
checks use `node "$study/source.mjs" restore`. Restore verifies
original hashes. Do not overwrite registrations or observations.
