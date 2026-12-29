# D009 · Beginner and same-result games

**Consumed 2026-12-30.** All 980 reviews finished. See the [score
inventory](scores.json) and [reproduced comparison](../../experiments/E289-beginner-validation/RESULT.md).
No collection needs resuming. No tuning or second claim of fresh
model confirmation. Preserve the blinded blocks separately from
coordinator keys. No participant responses have been collected.

2026-12-30. [Study](../../experiments/E289-beginner-validation/plan.md)
and [manifest](manifest.json). Derived from 60 guarded CC0 Lichess
blitz fragments (June–August 2026) in the D006 cache. [Admission](admission.json)
required. No new acquisition. Exclude 55,086 previously observed players
through D008. Scanned 862,250 complete records. Invalid and overlap
skip counts cover visited candidates. Matched draws are eligible.

First 150 ordinary games, then 170 same-result pairs with distinct
opponents. Both colors stay with their game. Only the focal player's
games enter each paired contrast. 490 games, 810 accounts. No tuning
or manual exposure of game data. Every game is rechecked against the
original fragment on replay.

Use the original verification snapshot and frame cache. One controller
at a time. Status is a checkpoint, so it can outlive a controller.
Pause saves completed games and exits. Resume after preflight will
validate and reuse them and repeat only unfinished games.

```powershell
$study = 'research/experiments/E289-beginner-validation'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
# Wait for the paused checkpoint and exit before powering off.
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```
