# E386 · Does E383 improve ordering or change the score distribution?

2027-01-01. Exploratory attribution of the already observed E383
first-game result on June development players. Repeated training
reduced average error below 2000, but its scores were less dispersed
and its beginner errors were much larger than E315's. An improvement
against a baseline can come from predicting different numbers even
when predictions put players in exactly the same order. Check that
explanation before considering any more work on the objective.

## Scope and reconstruction

Use the prior D001 D002 training permission and guarded D025 June fit
inputs only. No new searches, fits, model selection, game acquisition,
calibration or test evaluation. Read the D017 development cohort only
for E315 exclusion, as in E383. Confirm the full D025 reservation against
all 13,290 D017 games and 15,505 accounts. Select June fit by role
before unpacking the shared E325 feature archive. Keep the prior E376
external B/H integrity check, individual E315 direct forecasts, and
E383 input and record fingerprints. Reuse the two isolated E383
outputs under local run 6ac89400937f4e059d7b5cbed7a07c41. Require
the exact committed run records, receipt, code, dependencies, input
digests, model hashes and result bytes from both. Never regenerate
missing models. Independently predict each of the 10,000 general
players with its held E380 fold's E383 models. Also replay all 445
supplemental transfers across folds. Require both exact prediction
digests, the original training digest and full E383 aggregate including
three-game diagnostics before any new calculation.

Analyze **game one** of the 10,000 general players only, one observation
per player. No transfer cases, later games, sampling weights or
averaging. Comparing a cohort's rankings makes the transformations
retrospective and unsuitable as estimates for an individual. E316
learned an affine widening from observed rating moments with a
different cohort. This study exchanges existing sets of predictions
without inspecting any ratings to choose a transformation. No
promotion or tuning regardless of outcome.

## Crossed distributions and rankings

Let C denote in turn B (E315 direct, primary), independent training and
sham. Let R be E383 repeated training. In each of the five held folds,
use all general players, including players at 2000 or above. Sort by
each side's raw first-game score. Break exact ties by the ascending
hexadecimal SHA-256 of `E386:` plus zero-based general ordinal,
then ordinal. Use the same key on both sides. Log tie counts.
At each player's R rank assign the C score occupying that position,
giving O, the order-only change. At their C rank assign the R score,
giving S, the distribution-only change. Verify exact sorted multisets
within folds, including ties. No pooling across folds, label or
target-rank matching, band-specific sorting or rounding. Compute the
swaps on forecast-only inputs before grouping for evaluation.

Let L be absolute error on the unrounded first pregame rating. Positive
terms are improvements. Compute the following per player and average.

* Total gain is L(C) − L(R).
* Order gain is the mean of L(C) − L(O) and L(S) − L(R).
* Distribution gain is the mean of L(C) − L(S) and L(O) − L(R).
* Dominance is distribution gain minus order gain.

Require exact additivity to numerical tolerance. Report both paths as
well as the symmetric accounting. The distribution term includes
changes in location, spread and shape. A lower SD does not isolate a
causal effect of width. Report SD, mean, deciles and median overall
and within fold. No second adjustment to improve the scores.

## Attribution, ranking and safety

Primary contrast is raw MAE below 2000 against B. Require positive
lower 95% limits for both total gain and distribution gain, and a
positive lower limit on dominance, to describe the benefit as chiefly
distributional. Symmetric rule for ordering, with a negative upper
limit on dominance. Otherwise call the contrast unresolved. Also flag
a change of sign between paths and report what independent and sham
comparisons imply about the training mechanism. The interpretation
is conditional on this exposed sample and the observed distributions,
without multiple-testing claims.

Use E322's fixed-mix paired 5,000 player draws, seed 322. Hold six
true-band sizes fixed. Use identical draws for both paths and each
contrast. Form intervals for the gains, including the paired dominance
difference, by the same 2.5/97.5 percentile indices. Verify total
against E383 point estimates and bounds. These intervals condition
on the fitted models and **fixed** observed rank exchanges. They do
not include variation from refitting or re-estimating cohort ranks.
Report general, below 2000, below 800, 800–999, 1000–1399, 1400–1799,
1800–1999, 2000–2499 and combined 1800–2499 groups. Mark groups
below 50 players unresolved. Never interpret a wide interval around
zero as proof of safety.

Separately count within-fold concordance of the two original raw
forecasts with actual ratings, among all distinct-rating pairs and
among pairs at least 200 points apart. Give forecast ties half credit.
Include beginner versus 1000–1399 pairs. Report disagreements in
both directions and pair counts. Pairs share players. Do not treat
pairs as independent observations or use pair counts as sample sizes
for inference.

Use E322 audits for all three changes versus C, plus both hybrids
versus B when C differs. Include raw and 50-point grid MAE and signed
bias, harmed players and increases of at least 100 points in absolute
error, reductions to already-low or tied estimates on each scale, and
false sub-800 displays in both middle bands. Keep unrounded targets
for displayed error and grid targets for grid direction. Any further
cut is a safety failure, as is any increase in raw or displayed MAE
in either middle band. These descriptive checks cannot overturn an
E383 failure or justify shipping a hybrid.

## Reproduction

Freeze the study and E383 evidence before use. From the repository
root with the pinned E281 source and both E383 archives present run

```powershell
$study = 'research/experiments/E386-order-scale'
node --test --test-concurrency=1 "$study/order.test.mjs"
& "$study/replay.ps1" -Revision (git rev-parse HEAD)
```

Two sequential independent clean exports. Use one logical CPU and
6 GiB Node heap. Budget approximately 1–3 minutes per pass with
a first 36 input check and E383 reconstruction checkpoint. Require
matching receipts, results and scientific records with input and
reconstruction digests. Retain aggregates and digests only, expected
under 4 MiB per pass. Do not copy model files or player rows into
the study. Stop on any missing or mismatched proof.
