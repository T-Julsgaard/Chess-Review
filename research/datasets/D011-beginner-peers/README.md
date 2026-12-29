# D011 · New peers and a separate test

2026-12-30. [E290 plan](../../experiments/E290-beginner-peers/plan.md)
and [manifest](manifest.json). Derived from the 60 exact D001 CC0
Lichess blitz fragments, June–August 2026. No new acquisition.
Require the D006 guarded snapshot and existing cache.
[Admission](admission.json) and exclusion inventory through D010.
The sampler checked 862,250 complete records, excluding 59,296 prior
accounts and 35,586 games before selection. Invalid and overlap counts
apply to visited candidates.

The 300 scored reference games are the first 180 below-800 and
120 lower-band games from D010 training in its frozen hash order.
Keep those two groups separate from the 1,400 other D010 training
games used to fit the new board model. D011 adds 400 untouched games
with 800 different accounts. 160 ordinary, 80 below 800, 60 at
800–999 and 100 at 1000–1799 by lower rating. Verify normalization
and exact source locators on replay. The training reader does not
open the D011 test games. The collector saves separate observation
files for the reference and the test, with per-game restart points.

```powershell
$study = 'research/experiments/E290-beginner-peers'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
# Wait for the paused checkpoint and exit before powering off.
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Status is a saved checkpoint and can outlive the controller. Only
run one controller at a time. Restart rechecks signatures and repeats
unfinished games only. Do not overwrite registered inventories.
