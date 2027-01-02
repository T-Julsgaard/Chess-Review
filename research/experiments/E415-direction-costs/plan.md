# E415 · Directional costs and limits of combining estimates

2027-01-02. Register before measurement. June development only.
[E414](../E414-single-player-rank/RESULT.md) produced individual
estimates with and without pace. Its averages improved across the
board while some already-low estimates fell further. Determine
which direction supplies the gains, what the 100-point measure
omits, and whether protecting every such estimate could suffice.
[E403](../E403-cut-capacity/RESULT.md) studied a different score pair
with a sparse matched warning. No fitting or tuning here.

## Admission

Use the verified E281 D001 D002 training gate. Reproduce the June
part of E414 including all 10,000 general D025 fit histories, nested
folds, rank models, calibration maps, outputs and result digest.
Exclude calibration, July and supplemental players from measurement.
Keep a locally hashed compressed file of held forecasts and targets
in ignored storage for reproducible further work. Keep game details
and identities out of summaries. No new searches or downloads.

## Direction

Use exact y before game three and E414 reporting bands. B is the
three-game E315 direct average. For each of E414 plain and pace,
compare the whole change, just decreases, just increases, one step
in either direction (limit raw change to 50 before rounding) and
one step in each direction separately. Include unchanged players
in every denominator. Report both raw and displayed values against
exact y. Use the same clipped 50 grid. Require upward plus downward
gains, gross losses and counts to match each corresponding full
change. Verify a one-step policy cannot change displayed error
by more than 50. It cannot itself meet both >50 beginner targets.

Report mean absolute error, gain, every worsening, gross harm
(sum of increases in absolute error divided by group size),
gross improvement, both ≥100 counts, losses of less than 100,
and further cuts at or below y. Count cuts from rounded ties too.
For full and one-step proposals give 95% limits on displayed gains
and gross harm with 5,000 paired within-band player draws, seed 415,
fixed counts and forecasts. No adjustment for repeated development.

## Upper bounds

First allow an impossible safeguard knowing y. Reject any downward
change if B ≤ y, D(B) ≤ y, or D(B) equals D(y). Keep all other
actions. This measures the effect of removing those cuts exactly.
It cannot be implemented without the true label.

Then permit any real value between the smallest and largest of B,
plain and pace on each player. Project y onto these bounds. This
is the best possible gain with hindsight on both scales because
nearest-grid rounding is monotone and minimizes distance to y.
Compare with the same calculation using only B and each arm, and
adding E321 plain H to the full range. Verify against exhaustive
small display cases. For required gains exceeding the three-score
ceiling, compute the least number of players that must go outside
that range even if allowed to reach their individually best
possible rating. Sort remaining benefits descending. This ignores
selection and all other costs, so it is only a necessary condition.

Keep original E414 thresholds against B, including at least half the
positive H gain and a positive gain in each beginner band on both
scales, no deterioration at 1000–1399, 1400–1799, 1800–1999, under
2000 and overall, no further decreases or lowered rounded ties.
Fewer than 100 per band leaves safety unresolved. Hindsight methods
can only rule out proposed approaches. No production changes.

## Reproduction

~~~powershell
$d = 'research/experiments/E415-direction-costs'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap. Expected 2–5 minutes each, limit 20 minutes each. Interrupt
to stop and restart from the pinned revision. E415_CACHE accepts an
identical E410 timing cache. Match receipts, inputs, fits, predictions,
cache and results. Target 8 MiB aggregate evidence and 2 MiB per
local cache.
