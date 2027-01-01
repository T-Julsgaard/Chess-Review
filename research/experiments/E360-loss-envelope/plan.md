# E360 · Repair just the second-largest loss response

2027-01-01. Diagnostic on previously exposed June data. No deployment.
[E348](../E348-response-attribution/RESULT.md) attributed large reversals
to the second-largest WDL loss in the E315 tree ensemble. A substantially
different constrained fit in [E353](../E353-monotone-loss/RESULT.md)
eliminated the drops but missed the beginner and intermediate goals.
Is it possible to avoid many of these declines while disturbing less
of the original estimate?

## Design

Use E348's exact D025 first games, SF19 scores, direct and shipped
controls and fixed-root single correction. Require D001 D002 train
permission, admission and membership checks, E325 original feature
parity and a matched E348 aggregate rebuilt in memory. Do not fit on
any roles or access July or August evaluations. Keep all 2,317
players for strength, including the 75 without an eligible correction.
Report response only among eligible players. Primary population
below 2000, plus overall and six E341 bands. No new searches.

For fixed values of all other inputs let f(s) be the original E315
score as its second-largest WDL loss varies from zero to one. The
E341 intervention chooses a decision using the larger of public and
WDL loss. These are different quantities. Evaluate f at every distinct
upper endpoint of a split interval and at 1. Splits use ≤ on the left,
so this covers all attainable values, including an isolated zero. Use
the exact same arithmetic and tree order as E315. Verify the cell
containing the observed s matches its direct estimate exactly.

The primary is U(s) = max over z ≥ s of f(z). It is nonincreasing
and never lowers the original estimate. Any other nonincreasing
function staying above f must dominate f(z) at s for every such z,
so U makes the smallest possible increase under these two conditions.
It can worsen existing overestimates. Measure that harm directly.
For a diagnostic only, L(s) = min over z ≤ s of f(z) and M(s) =
(L(s) + U(s))/2. M is also nonincreasing and allows cuts. It does
not inherit U's individual protection. No choice or tuning between
the two. Neither rule claims monotonicity when multiple features
change. Artificial combinations of tree inputs may be unrealistic.

## Measurements

Compare each change with the *same* direct scores before and after the
intervention. For raw and displayed scores count original declines,
repairs, new declines, total declines, declines of 100 or more, rises
and ties. A repair means the new score no longer declines. Report
the paired reduction in decline rate below 2000 with E324 intervals.
Keep sample counts separate from June design-weighted proportions.

On unchanged games measure raw and displayed weighted mean absolute
error against first pregame rating, gain over direct, decreases on
already-low or tied estimates, increases on already-high or tied
estimates, harm, large harm and size of the change. Compare displayed
values to the displayed target for ties and to unrounded rating for
error. Report current SF19 Moves only for context. Reuse E324 paired
player resampling with fixed band mix, 5,000 draws and seed 324. Treat
intervals as descriptive and unadjusted. This is development reuse.

Continue investigating U only if it resolves at least half the raw
and displayed declines below 2000 after new reversals, creates no
new severe declines, does not reduce visible rise rate, and does not
increase raw or displayed error in either beginner band, either
intermediate band, 1800–1999, below 2000 or overall. Require zero
further cuts at both scales by construction. A failure retains E315.
Do not promote M. No production substitutions.

## Replay

Freeze source before runs. Use one process and the E348 pilot and
time limits. Check compressed and decoded input proofs, receipt,
membership, code and aggregate digests on two exports. Retain
aggregates only, under 64 MiB per pass. No personal data in reports.

~~~powershell
$study = 'research/experiments/E360-loss-envelope'
$env:E281_SOURCE = (Resolve-Path 'scratch/verify-d001-qJi4j5').Path
npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose train
if ($LASTEXITCODE) { throw 'Preflight failed' }
node --test --test-concurrency=1 "$study/metrics.test.mjs"
if ($LASTEXITCODE) { throw 'Tests failed' }
node --max-old-space-size=6144 "$study/study.mjs" train main
if ($LASTEXITCODE) { throw 'Main failed' }
& "$study/replay.ps1" -Task train
~~~
