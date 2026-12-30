# E303 · Single-game evidence and uncertainty

2026-12-30 · In progress · Research only

[Plan](plan.md) · [Data](../../datasets/D019-beginner-evidence/README.md)

Registration reproduced on 3,660 distinct players. Paired search
launched at `f8b17713`. Two independent runs of the D017 calibration
launched at `96e9b6b5`. Next freeze the matching calibration and
both engine archives, then score and reproduce the locked tests.

## Search recovery

From the repository root in PowerShell, one controller only. If
an unfinished run needs to stop, request a pause and wait for
paused status and process exit before shutdown. The controller
checks for a pause between engine queries. An incomplete game
can restart. Complete games are verified from atomic checkpoints.

```powershell
$study = 'research/experiments/E303-beginner-evidence'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve `research/runs/E303/search/` and the D019 caches and
earlier dependencies listed in [the dataset](../../datasets/D019-beginner-evidence/README.md).
Admission and provenance checks repeat on resume. Never overwrite
a finished inventory. After completion use the clean scoring replay.
