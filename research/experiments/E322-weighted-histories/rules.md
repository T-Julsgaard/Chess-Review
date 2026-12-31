# E322 · Frozen decision rules

2026-12-31. [Protocol](plan.md). Fit on the 2,184 E321 training
histories. Only the 412 D022 training supplements change weight.
Unit mass reproduces the E321 plain tree exactly. Ignore zero mass
before histogram construction. Weighted cut ranks, support and
gradient sums use absolute mass. This changes effective regularization
along with sample composition. The grid tests the practical recipe.

## Comparisons

The reference is the mean of three E315 direct scores, before rounding.
Use D017 cross-fitted predictions to define training residuals and the
two extra residual features. Use E315 directly everywhere else.
No prediction receives metadata, sampling weights or target labels.

* Direct predicts the first pregame rating with the 128 E321 plain
  features. Check exact equality to E321 at unit weight.
* Residual predicts first rating minus reference. Append the mean and
  range of the three reference predictions to the plain vector. Add
  the resulting prediction to the reference.
* Recalibrated E315 is a nonnegative-slope weighted least squares fit
  to the 806 general calibration players, as in E321. This is a
  sensitivity comparator, in sample on calibration.
* Agreement uses the higher of the direct and residual predictions for
  downward changes and the lower for upward changes. Do nothing on
  disagreement about direction. Smaller corrections are preferred.
* Low-only requires both predictions below a fixed ceiling and both
  lower than the reference. Fade the correction linearly across the
  last 150 points before the ceiling. Test 1000, 1100 and 1200, with
  zero or 100 points of additional upward margin. No upward change.
* Tail guard calibrates the margin from weighted calibration residuals
  against the higher prediction. Take the positive part of the 90th
  or 95th weighted percentile, add it to the higher prediction and
  use the smaller of this and the reference. This is a marginal
  empirical safeguard. It cannot certify safety conditional on a cut.

At every weight, test each named variant. Lock the grid before fitting.
Use raw estimates for mean absolute error. Evaluate additional cuts at
full precision and on the 50-point grid, including ties. Study 1800–1999
separately. Evaluate the 2000–2499 tail separately for visibility.

## Selection

Calibration chooses the candidate with the largest smaller fraction
of E321 plain gains retained across below 800 and 800–999. Require
positive gains of at least half the unit plain calibration gains in
each, no increase in raw error for 1000–1399, 1400–1799, 1800–1999,
all under 2000 or the full general population and zero further cuts
of already-low estimates, raw and displayed, in all general and
supplemental cases. Break ties by smaller general error then key.
If none passes, preserve the unmodified reference. Exclude unchanged
rules as candidate successes. Also retain a diagnostic leader among
active candidates satisfying all protections without a minimum
beginner gain, and among direct and residual fits by lowest under-2000
error, separately. No swapping finalists on test.

On the exposed D024 diagnostic, repeat the screen using the general
mix plus expanded and natural-only below-800 breakdowns. No threshold
adjustment after seeing the results. Report descriptive intervals for
unadjusted reference, E321 plain, calibrated E315, finalists and
direct/residual fits. The primary evidence is the direction and size
of subgroup effects, counts of further cuts and the remaining beginner
gain. No release can follow from this sample. No distinct test subgroup
or downstream Peers result is evidence of exceptional-game quality.
