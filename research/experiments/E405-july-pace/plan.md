# E405 · Frozen July check of clock-aware risk

2027-01-01. Register before training. [E404](../E404-pace-risk/RESULT.md)
found better ordering of harmful corrections at similar forecasts.
Its 5% rule failed. Check whether the information transfers to the
separate D026 July panel. This panel has earlier uses in rating
research. No selection, retuning or production decision from July.

## Development lock

Reproduce the E404 D025 June fit aggregate under D001 D002 training
permission on the verified E281 source. Read only the hash-verified
summary cache produced twice by E404. Recheck both compressed and
decoded hashes, row alignment, model inputs and prior fold predictions.
Fit E404's two standardized ridge regressions with the same penalty,
features, ordering and binary target to all 4,207 supported eligible
general players. Serialize both, verifying coefficient digests and
all fitted predictions against E404's solver. Freeze the paired
training runs, receipts and models locally before opening July.

## Separate evaluation

Under D001 D002 test permission require both locked training records,
source and coefficients. Use E336's July admission with E335's D026
manifest and game order. Recheck membership, disjoint focal players
and opponents including D025 exclusions, game labels and ratings,
the E315 direct forecasts and E321 plain forecast. Follow E404's
clock alignment and SF19 evidence checks on eligible July triples,
using D026 acquisition, test games and node inventory. Use only
8,000 general histories. Omit the 15 supplements. No engine work
or new downloads. Preserve B (the three-game E315 mean) when H
(E321 plain) does not give a lower display or clocks are unsupported.
No current rating, game result or opponent time enters prediction.

Repeat E404's fixed evaluation. Use exact game-three pregame ratings
as targets. Measure change in Brier score and in risk ordering for
a strictly worse vs strictly improved display, matching D(B), D(H)
and base plus increment. D is the clipped 50 grid. Keep the matching
cells, resampling strata, half ties, 5,000 paired cell draws, seed 404
and both sensitivity comparisons. The original fold hash is only a
bootstrap stratum in July. No July fitting. Require at least 100
disjoint pairs and 30 informative cells in the primary matched
comparison, with positive lower 95% limits both for ordering and
probability error reduction. Also report protected-vs-improved
support. Only the two primary checks establish transfer of the risk
signal on this panel. These are not promotion checks.

Repeat the unchanged 5% stress test on all general people for
context. Require both beginner groups to save a positive amount
and at least half the positive H gain over B on both scales, no
loss at 1000–1399, 1400–1799, 1800–1999, below 2000 or overall,
no further cuts at or below target, no rounded-account ties lowered
and at least 75 per band through 1999. No decision to release even
if all pass. Check observed worsening and average predicted risk
in fixed bins below 10%, 10–25%, 25–50%, 50–75%, 75–90% and 90%
or higher, including each lower endpoint. This describes probability
calibration only. Never pick an alternative threshold from these bins.

## Reproduction

~~~powershell
$d = 'research/experiments/E405-july-pace'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Task train -Revision (git rev-parse HEAD)
# After committing the paired June fit and verifying the lock
& "$d/replay.ps1" -Task test -Revision (git rev-parse HEAD)
~~~

For another cache location set E405_CACHE to the absolute path to
the main or repeated E404 pace.json.gz. If absent, regenerate it
at E404's frozen revision. Both hashes must match. Run two clean
exports per stage sequentially with one logical CPU and 6 GiB Node
heap. Expected 1–3 minutes per fit, 3–6 per test. Maximum 15 and
45 minutes respectively. Project test cost at 36 eligible histories.
Stop the command and rerun the interrupted pair at the same frozen
revision to resume. Check exact receipts, records, fits, inputs and
aggregates. Retain under 8 MiB per stage including the compressed
pair of June models and no individual test predictions.
