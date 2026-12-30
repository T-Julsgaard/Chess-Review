# E304 · Independent confirmation below 800

2026-12-30 · In progress · Research only

[Locked plan](plan.md) · [Data](../../datasets/D020-under-800/README.md)

1,217 games selected, with no overlapping accounts. Search
launched at `1d47e52c`. Next freeze both observation archives,
verify scores against a clean replay and report the decision
without pooling earlier cases.

## Search recovery

From the repository root in PowerShell, one controller only. If
an unfinished run needs to stop, request a pause and wait for
paused status and process exit before shutdown. The controller
checks for a pause between engine queries. An incomplete game
can restart. Complete games are verified from atomic checkpoints.

```powershell
$study = 'research/experiments/E304-under-800'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve `research/runs/E304/search/` and the D020 caches and
earlier dependencies listed in [the dataset](../../datasets/D020-under-800/README.md).
Admission and provenance checks repeat on resume. Never overwrite
a finished inventory. After completion use the clean scoring replay.
