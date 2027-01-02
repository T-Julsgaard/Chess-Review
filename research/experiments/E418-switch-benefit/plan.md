# E418 · Learn the benefit of the history switch

2027-01-02. Register before training. June development only.
[E417](../E417-beginner-routing/RESULT.md) could not reach the
800–999 target even with perfect selection inside its timed
agreement range. Instead of requiring agreement or a particular
predicted rating, train directly on the additional error saved by
choosing the lower history score. Count both additional harms and
all harms inherited from the rank estimate.

## Inputs and leakage checks

Use verified E281 D001 D002 training permission. Reconstruct the
[E414](../E414-single-player-rank/RESULT.md) development pipeline
and require complete agreement with E415, E416 and E417 results.
Use 10,000 general D025 June fit histories only. The six bands and
exact rating y before game three are unchanged. No supplements,
calibration or July data enter the decision study. No new searches.

B averages E315 direct forecasts. H is the E321 plain history score.
R is the E414 individual estimate, plain or pace. Keep E414 outer
test predictions and splits. For each of the five outer folds, fit
the new decision without access to any outer test players. Within
the remaining four folds, withhold one fold at a time and generate
R with the other three. Each R conversion in turn uses only rank
predictions from the three training folds, each predicted by the
other two. Reuse models only for identical sets of folds. Exclude
all test cells from every nested fit. Reversing outer test labels
must leave the switches identical. Use the same frozen B and H.
No identity, outcome, true band, sample flag or rating is a feature.

## Decision models

An opportunity exists when D(H) is strictly lower than both D(B)
and D(R), where D rounds to 50. No 1000 threshold. On other rows
keep R. Fit on supported timing histories only in both arms. Use
the plain policy on unavailable clocks in both. Predict the gain
in displayed absolute error saved from R to H divided by the drop
D(R)−D(H). This fraction lies in [−1,1]. Use positive prediction
for H, otherwise retain R. No threshold tuning.

Use weighted E413 ridge regression with penalty 0.05, an unpenalized
intercept and training standardization. Weight by the displayed drop.
Thus a unit error in the fraction carries more weight for a bigger
decision. The natural arm uses this alone. The protected objective
adds two prespecified changes from E344's training principle.

* Use half the natural population and half spread equally across
  rating bands. Apply multiplier 0.5 + n/(12 n_band), with counts
  from all supported inner predictions before finding opportunities.
* Subtract one further unit of benefit when D(R) ≤ y, penalizing
  taking an already-low estimate down by the full drop again.

Primary is the protected objective. Natural is a diagnostic control.
Use all 190 nonclock E404 features, adding the same 12 clock summaries
for pace. Append raw R, D(R), R−B, R−H, displayed drop and positive
parts of R and H above 1000, 1400 and 1800. Use actual held decisions
once. Never select by test labels. Store the paired decision scores
locally under ignored runs for reproducible analysis.

## Evaluation

Measure both scales against B and the same E414 R. Report selection
counts, retained 800–999 and below-800 gains, gross harm, large
losses, and downward cuts starting at or below target. Add rounded
ties on the grid. For the primary arm give 5,000 fixed-mix paired
player limits for displayed gains against B and R using seed 322.
In each band also report the switch rate and mean additional error
on people starting at or below y with R, keeping all such people
in the denominator. Use 5,000 paired player draws with seed 418 for
those limits. Results condition on predictions and repeated June
development. Track how much of each gain comes from outside E417's
original agreement set.

Preserve half of each positive H gain and a positive gain on each
scale in both beginner bands. Require no increase versus B at
1000–1399, 1400–1799, 1800–1999, under 2000 and overall. Require
no further cuts at or below y from B or R and no lowered rounded
ties. Require at least 100 players per band for confirmation.
Separately compare intermediate means to R. No production change.

## Reproduction

~~~powershell
$d = 'research/experiments/E418-switch-benefit'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap. Expected 3–6 minutes each, limit 25 minutes each. Interrupt
to stop and restart from the pinned revision. E418_CACHE accepts
the identical E410 timing cache. Match receipts, inputs, fits,
predictions, local cache and aggregate results. Target 8 MiB
tracked and 2 MiB per ignored decision cache.
