# E419 · Does the learned history decision transfer?

2027-01-02. Register both stages before fitting. [E418](../E418-switch-benefit/RESULT.md)
passed the four June mean targets with its primary timed objective
and failed individual protection. Test those outcomes together on
D026 without changing the model design, thresholds or timing fallback.
The July panel has prior research uses. It is disjoint from June,
not an untouched final validation set. No tuning or production work.

## Lock

Use the verified E281 D001 D002 training gate. Reproduce the E418 June
fit stage, nested switch predictions, all E414 through E417 comparisons,
decision digests and complete E418 result. Verify both registered E418
runs and their cache hashes. Require the registered primary timed
model to have passed both scales' average gates. Then train the final
four decision fits once per reproduction on the full D025 general
June development panel using **out-of-fold** E414 estimates. Each
E414 training estimate and its conversion excludes that player's
entire fold. No use of the all-player model on its own training
users. Use E418's exact weights, 0.05 penalty, eligibility, positive
threshold, features and no-clock fallback. Keep the 190/202 E414
models and conversions byte-identical to their original June lock.
Roundtrip the decision models and verify all predictions and feature
dimensions. Commit the models and two matching training records
before July admission. No D026 inputs in either training export.

## July replication

Under D001 D002 test permission require the two locked June fits for
both E414 and E419. Use E414 admission and its verified July timing
cache. Verify the two original E414 July records, cache byte length,
compressed and decoded hashes and E405 eligible-player digest.
Recheck D026 source and model membership, games, labels, rosters and
exclusion of June people and opponents. Require the E414 input,
forecast and result digests. Retain all 8,000 general July histories.
Exclude the 15 supplements. Use the same frozen E315 B and E321 H.
Require predictions in isolation to be identical with reversed scoring
order and without labels. No new searches, downloads or calibration.

## Decision

Use the E418 raw and display comparisons for each of the four frozen
arms against B and the corresponding E414 rank score R. Use the exact
rating y before game three, the same six bands and under-2000 and all
groups. Retain the same 5,000 fixed-mix draws and protected subgroup
intervals. Report how many intermediate players with R at or below
target were lowered further and their mean additional error, including
unchanged people. Compare the benefits inside and outside the E417
condition. Do not select among controls.

The primary mean result replicates only if the weighted timed arm
retains a positive gain and at least half the positive H gain in both
beginner groups and no decline versus B for either intermediate band,
1800–1999, under 2000 and overall, on both scales. Report any decline
relative to R separately. Require no further reductions of low or tied
estimates from either reference and at least 100 players per band for
safety. A mean replication cannot clear individual safety failures.

## Reproduction

~~~powershell
$d = 'research/experiments/E419-july-switch'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Task train -Revision <registration-commit>
& "$d/replay.ps1" -Task test -Revision <June-lock-commit>
~~~

Run two sequential clean exports per stage, one logical CPU and
6 GiB Node heap. Estimate 2–5 minutes per June run and 1–3 minutes
per July run, limits 25 and 15 minutes. Interrupt to stop and restart
only the unfinished stage from its frozen revision. E419_CACHE and
E419_JULY may point to identical E410 and E414 timing caches.
Reproduce all records, fits, admissions and outputs. Budget 8 MiB
per stage. No production changes.
