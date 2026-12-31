# D023 · Direct SF19 band evidence

2026-12-31 · [E318 plan](../../experiments/E318-sf19-bands/plan.md) · [Scoring rules](../../experiments/E318-sf19-bands/rules.md) · [Results](../../experiments/E318-sf19-bands/RESULT.md)

## Data lineage

Reuse the verified [D022 window](../D022-beginner-intervals/README.md)
from the registered August 2026 Lichess CC0 standard export. No new
downloads. D001 and D002 preflight and the pinned permission guard apply
at each stage. The [exclusion loader](../../experiments/E318-sf19-bands/prior.mjs)
checks membership through every D022 role, using only earlier IDs for
exclusion. All 7,182 D023 accounts are distinct including opponents.

The [selector](../../experiments/E318-sf19-bands/panel.mjs) admits
a single qualifying game. This recovers players excluded by D022's
three-game requirement. Standard rated blitz only, normal termination,
both players below 2500 and within 200 points, no bot titles, at least
ten choices on each side. The selected side comes from a game hash
independent of selection order. The general sample is unstratified
among eligible remaining games. It does not represent every player
or site. The additional samples intentionally change class frequencies.
Never use them to estimate the general frequency of beginner play.

The [registration](manifest.json) and [independent export](registration-replay.json)
reproduced the same membership, receipt and file hashes at `e68dbd57`
in 120 and 119 seconds. Of 3,008,283 records in 209 frames, 382,255
passed metadata and overlap screening. The first 2,200 valid, disjoint
games formed the general group. Added 541 below 800 of the planned
1,350 and all 850 at 800–999. No replacement sampling.

| Role | General | Extra below 800 | Extra 800–999 | Games | Compressed bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fit | 0 | 325 | 510 | 835 | 283,694 |
| Calibration | 1,000 | 0 | 0 | 1,000 | 370,336 |
| Test | 1,200 | 216 | 340 | 1,756 | 629,101 |

## Collection and recovery

The [collector](../../experiments/E318-sf19-bands/collect.mjs) uses
only 19 Lite at 20,000 nodes, single-threaded per engine with nine
workers. Only nonforced decisions by the selected player are scored.
Nulls denote intentional omissions. The full prefix still advances
over all moves, including skipped ones. Cache matches require identical
engine protocol, move history and played-move restriction. Verify
prior inventories and score files including D021's sparse membership.
The frozen raw observations can support further models without another
search. Fit, calibration and test are stored separately.

[Collection inventory](scores.json) at `4719b160`. The 12-game pilot
projected 20.6 minutes and 16,791,251 checkpoint bytes. The entire
collection including input admission and score verification took
1,231 seconds. We scored 114,322 nonforced decisions, with 167,823
search calls and 21,561 verified cache hits. Raw checkpoints occupied
16,503,185 bytes. The three compact score archives total 1,510,271
bytes. No 18 searches were launched.

To inspect or pause an active run from the root, use the commands
below. Wait for paused status before shutdown. Resume revalidates
the source, inventory and completed checkpoints under the ignored
`research/runs/E318/search` directory. Only active work on unfinished
games needs repeating. The collector takes an exclusive process lock.
A completed inventory does not launch a new queue. Restore the D022
frames and E297 exclusion cache by their documented procedures if
needed. The raw local checkpoint set is unnecessary for model replay.

```powershell
$study = 'research/experiments/E318-sf19-bands'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
node "$study/collect.mjs" status
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE) { throw 'Preflight failed' }
node "$study/collect.mjs" resume
```

With the committed scores and source cache, use E318's replay commands
for numerical reproduction. For registration alone use
`& "./$study/replay.ps1" -Task panel`. Compare the output file hashes,
receipt, accounts, quotas and counts against the retained manifest.
These test cases are exposed once E318 has evaluated them. Never treat
further adjustments on these players as independent validation.
