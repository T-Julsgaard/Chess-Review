# E413 · Can playing pace improve player ordering at a fixed scale?

2027-01-02. June development only. Register before training.
[E401](../E401-history-order/RESULT.md) attributed most E321 beginner
gains to shifting the scale. E404 predicted risk only for downward
corrections, E349 fit partial adjustments, and E412 charged for
range misses. Instead train directly on percentile ranks over all
rating levels and isolate what ordering alone buys at fixed values.
No change to the actual Moves only method, Peers or production.

## Fit

Through verified E281 D001 D002 training permission, reproduce the
June E410 inputs, cache, fits and outputs. Use the same 10,000 general
D025 fit histories, held folds, six rating bands and exact game-three
pregame target y. No targeted players, calibration or July evaluation.
For each training fold complement use the supported players only.
Target the empirical midrank (count lower plus half of equal ratings,
divided by training count). Never form labels across splits.

Fit standardized ridge regressions of ranks with the E404 unpenalized
intercept and penalty 0.05. Use all 190 nonclock E404 features in
both arms, adding only the 12 E410 pace inputs in the second arm.
Use unbounded linear outputs to avoid clipping ties. Predict the
same clock-free score in both arms on missing clocks. Verify the
continuous solver against E404 for binary labels and test held-label
permutation invariance. B is the mean E315 direct score and H the
E321 plain model. Neither forecast was trained here.

## Ordering and scale

For each beginner band against each intermediate band compute
pair ordering, half credit for ties, using E401 enumeration and
5,000 paired within-band player draws (seed 401). Compare pace to
both B and the matched model without pace. Require positive lower
95% limits against each in all four comparisons to establish a broad
ordering gain. Treat limits as descriptive, conditional on training.

For a separate diagnostic, reassign exactly the same raw B values
within each held fold to the new order, using E386 exchange and
tie convention. Preserve the value list before and after rounding.
Compute the two models' raw and grid errors against exact y. Use
E386 paired draws with seed 322 for direct gains versus B and
against the clock-free ordering. Report cuts from at or below y
and from rounded ties. This assignment requires the full cohort.
It supplies a diagnostic and cannot be used to score an individual.

For both scales require at least half the positive H gain and a
positive gain in both beginner bands, no deterioration at 1000–1399,
1400–1799, 1800–1999, under 2000 and overall, no further cuts or
lowered rounded ties. Count fewer than 100 per group as unresolved.

## What any monotone scale could achieve

Using E401's integer dynamic program, check *all* shared nondecreasing
50-point outputs from 0 to 5000 based on the raw learned ordering,
both as full replacements and caps on B. Pool exact ties. Keep the
original H-derived displayed beginner requirements fixed across both
models. Use the same individual and joint gain objectives and
penalties from 1 through 65536 by doubling to certify lower bounds
on cuts starting at or below exact y. Also compute maximum gain
without these cuts. Allow perfect hindsight and ignore raw protection,
rounded ties above y and intermediate mean loss. A positive lower
bound excludes safe recalibration within that family. Zero cannot
prove safety. No tuning on this diagnostic.

## Reproduction

~~~powershell
$d = 'research/experiments/E413-rank-pace'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap. Expected 2–5 minutes each, limit 20 minutes each. Interrupt
to stop and restart from the pinned revision. E413_CACHE accepts an
identical E410 timing cache. Match receipts, inputs, fits, predictions
and outputs. Keep at most 8 MiB aggregate evidence.
