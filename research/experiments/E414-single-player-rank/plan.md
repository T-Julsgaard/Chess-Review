# E414 · One player's three-game estimate from a frozen rank scale

2027-01-02. Register both stages before fitting. [E413](../E413-rank-pace/RESULT.md)
improved ordering, but its cohort exchange used other evaluation
scores and failed individual safety. Can the ordering benefit
survive when just one player is available? Treat signal transfer
and release safety as separate decisions throughout.

## June development and lock

Use verified E281 D001 D002 training permission. Reproduce E410 and
E413 in full on 10,000 general D025 June fit players. Same features,
folds, clocks, targets and models. For each outer fold, train E413's
two regressions on supported players in its complement. Fit each
conversion only on that complement. Rotate across its four remaining
folds, training ranks on three and predicting the fourth. Pool those
out-of-fold ranks from supported histories and sort them. Independently
sort the raw three-game averages B for the same supported histories.
Associate each ordered rank with the B value at its ordinal. Pool
exact rank ties to the mean of their assigned values. Between knots
interpolate linearly. Clamp outside the training support to the
nearest endpoint. Use the plain model and plain conversion if timing
is missing. No true rating, sample flag or evaluation cohort enters
scoring. Do not mix the two branches' calibration tables.

Test the outer folds on each player in isolation. Require exact
prediction parity with JSON roundtrip and reversed evaluation order.
Check fitted rank outputs against E413 held proofs. Compare the
resulting score distribution to B with mean, standard deviation,
percentiles and clamped counts. Compare individual outputs to the
E413 fold exchange for diagnosis only. Finally fit both regressions
to supported histories from all five folds and learn both conversion
tables using the original five held predictions. Serialize weights,
knots and rich input key order. Freeze paired results and models in
Git before admitting any July input. Never deploy from this study.

## Transfer gate and July evaluation

Advance to an ordering replication only if June mean absolute error
falls versus B on both scales in both beginner and both intermediate
bands, and the 95% lower limit of the overall displayed improvement
is positive. This diagnostic can advance even when safety fails.
Require the same results for replication. Test the frozen pair once
with a deterministic reproduction. No selection, retuning or further
training from July results.

Use E405 admission under D001 D002 test permission. Verify the June
lock first, D026 membership, chronology, label and roster exclusions,
E315 and E321 predictions and the same SF19 20,000-node and registered
clock evidence. Include all 8,000 general July histories, excluding
15 supplements. Check E405 eligible-player timing hash separately.
E405 retained only the digest, so reconstruct all histories from
the approved local archives. No engine work or new downloads. The
July panel is separate from training and has prior research uses.
Store a compressed hashed timing cache locally for further replay.

## Same metrics in both stages

Use E413 raw and grid metrics against the exact third pregame rating,
B, plain and pace. Retain the original thresholds of half the positive
E321 H gain with a positive gain for each beginner group. Require no
mean loss in either intermediate band, 1800–1999, under 2000 and all
players, no further decreases at or below target and no lowered rounded
ties. Require at least 100 per band to confirm safety. Report comparison
with pace vs plain and B separately. Compare the converted unrounded
ordering against B and plain in all four E413 cross-band comparisons.
Require positive 95% lower limits in all eight for broad discrimination.

For each band show both directions of changes in displayed absolute
error of at least 100 versus B. Report paired rates with 5,000 player
draws (seed 414), separating severe losses starting at or below the
recorded rating and lowered further. Use E413's 5,000 fixed-mix draws
(seed 322 for errors and 401 for ordering). Limits are descriptive,
conditional on learned models and without refitting. Ratings remain
noisy. Timing can reflect many factors unrelated to strength, and its
availability to extension users is unverified.

## Reproduction

~~~powershell
$d = 'research/experiments/E414-single-player-rank'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Task train -Revision <registration-commit>
& "$d/replay.ps1" -Task test -Revision <June-lock-commit>
~~~

Two sequential clean exports per stage on one logical CPU and 6 GiB
Node heap. Estimate 2–5 minutes per June run and 4–10 per July run.
Limits 20 and 45 minutes each with a July pilot after 36 histories.
Stop by interrupting, restart just the uncompleted stage at its frozen
commit. E414_CACHE may specify an identical E410 timing cache. Require
matching receipts, records, model, input and result hashes. Target
8 MiB tracked per stage and 4 MiB per ignored timing cache.
