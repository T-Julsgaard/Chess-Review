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
