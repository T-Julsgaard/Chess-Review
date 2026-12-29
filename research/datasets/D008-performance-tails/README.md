# D008 · Paired wins and losses below 2500

**Consumed 2026-12-30.** Both builds completed 400/400 games. The
[inventory](scores.json) pins both compressed score files. [E288](../../experiments/E288-performance-tails/RESULT.md)
reproduced the comparison from frozen observations. No collection
remains active. Replay and diagnostics only. No tuning or fresh claims.

2026-12-29. [E288 plan](../../experiments/E288-performance-tails/plan.md)
and [manifest](manifest.json). Derived from the 60 CC0 Lichess D001
blitz fragments in the D006 guarded cache, June–August 2026. No new
downloads. [Admission](admission.json) and original exclusions through
[D007](../D007-decision-evidence/README.md) required. The sampler
scanned 862,250 complete records and excluded 54,486 prior accounts.
The invalid and overlap counts apply only to visited candidates.

All quotas filled. Each pair is two games by one focal player against
different opponents, 400 games and 600 distinct accounts. Both games
belong to one test unit. There are 30, 30, 90, 40 and 10 units in
the five registered bands. Keep normalized games private to the
guarded runner. No tuning. Verify every game against original bytes.

From the repository root in PowerShell, with the D006 cache and guarded
snapshot in place, use the following controls during collection.

```powershell
$study = 'research/experiments/E288-performance-tails'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
# Wait for the paused checkpoint and exit before powering off.
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Only one controller at a time. Status is a saved checkpoint and can
outlive the controller. Checkpoints bind the exact game, inventory,
search protocol, code and restrictions. After a sudden shutdown only
incomplete games need new searches. Reuse D007 and earlier scores at
matching histories and restrictions.
