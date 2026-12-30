# E298 · Comparing performance losses

2026-12-30. [Plan](plan.md) fixed. D017 development only.
The [reference](train.json) and [clean export](reference-replay.json)
match over 6,300 training sides. Existing equal weighting and
recovery scores reproduced exactly. Paired collection in progress.
Freeze both archives before scoring. No production changes.

## Search recovery

From the repository root in PowerShell, one controller only. If
an unfinished run needs to stop, request a pause and wait for
paused status and process exit before shutdown. The controller
checks for a pause between engine queries. An incomplete game
can restart. Complete games are verified from atomic checkpoints.

```powershell
$study = 'research/experiments/E298-performance-loss'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve `research/runs/E298/search/` and the D017 caches and
earlier dependencies listed in [the dataset](../../datasets/D017-longer-history/README.md).
Admission and provenance checks repeat on resume. Never overwrite
a finished inventory. After completion use the clean scoring replay.
