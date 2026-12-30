# E299 · Independent ranking and stability test

2026-12-30 · **In progress** · Research only

[Locked plan](plan.md) · [Data and recovery](../../datasets/D018-independent-ranks/README.md)

All 1,720 groups were selected. The clean export reproduced the
membership and receipt. Paired search launched at `e0a337b6`.
No results opened. Next verify search checkpoints, freeze both
observation files, then evaluate the locked comparisons and check
the result hash against a clean replay.

## Search recovery

From the repository root in PowerShell, one controller only. If
an unfinished run needs to stop, request a pause and wait for
paused status and process exit before shutdown. The controller
checks for a pause between engine queries. An incomplete game
can restart. Complete games are verified from atomic checkpoints.

```powershell
$study = 'research/experiments/E299-independent-ranks'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve `research/runs/E299/search/` and the D018 caches and
earlier dependencies listed in [the dataset](../../datasets/D018-independent-ranks/README.md).
Admission and provenance checks repeat on resume. Never overwrite
a finished inventory. After completion use the clean scoring replay.
