# E465 · Train the penalty curve on all qualifying comparisons

2027-01-02 · D025 June development · [E464](../E464-player-pairs/RESULT.md)

## Question

E454 trains on one widest tactical contrast per eligible player.
Does training with a player's full set of eligible comparisons help
the E462 pooled ordering while retaining beginner improvements
and protecting intermediate players? E464 changes evaluation pairs
without retraining. Here change only training and keep the original
selected comparisons as primary.

## Fit

Repeat E452–454, E460, E462 and E464 on the frozen June data and
verify their aggregate hashes. Keep E454's same knots, constraints,
penalty 0.04, initialization, convergence tolerance and eligible
general fit players. In each of the five held-player folds exclude
all games from the held players from fitting and the reference.
Use all general fit players for calibration and extra beginner
evaluation. No training on either of those groups. For each training
player enumerate E464's pairs with a tactical-rate gap at least 0.05
minus 1e−12. Minimize the same regularized logistic objective with
weight 1 / eligible pair count on each loss term. Verify total loss
weight equals E454's player count. Check that running the new solver
on one selected pair per player reproduces E454 coefficients and
diagnostics, including iterations and objective. No hyperparameter
search, alternative weighting or selective switching.

## Scoring and gates

Use the single E462 pooled rank recipe unchanged on both displays.
Compare the new fitting method against RMS and the E462 selected-pair
fit. Use E464's original cohorts and player-weighted changes with
half credit for ties. Verify E462 displays on every game before
substituting weights. Keep the chosen and expanded sets for each
cohort and common-player remaining comparisons. Retain the original
direction and uncertainty requirements. Evaluate the Peers and
account-free percentile separately.

* Require positive gains versus RMS on the original 800–999
  comparisons in each general sample with 95% lower bounds above
  zero, no negative direction below 800, incomplete 800–999 and
  all, incomplete and exceptional comparisons within each intermediate
  band. Also require those directions on the expanded view (positive
  for 800–999, no interval gate there).
* Require a nonnegative difference versus E462 at 800–999 on the
  chosen and expanded sets in both general samples. At least one
  previously failing original direction must improve to nonnegative.
  Compare conditional paired player intervals. Do not select a
  result from the extra beginners.
* Preserve the E462 checks on no increase versus RMS in flat triples
  or, for Peers, games matching the rounded account across the two
  general samples. Reject any strict reversal of a selected comparison
  on which both RMS and the new single learned display are correct.
  Check all 64 incomplete 1400–1799 calibration players. Record
  display edits versus E462 by band and direction, including new
  losses. Never use an account rating for the percentile calculation.

Intervals use 5000 whole-player draws with E464 arithmetic, seeds
starting at 465 in report order. Omit intervals below 40 or for
coincident endpoints. Intervals condition on learned fits and reflect
repeated June development checks. A pass would justify a follow-up
only. No independent test, no release and no accuracy or strength
changes.

## Execution

Run `./research/experiments/E465-train-all-pairs/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Two independent clean exports,
one logical processor, 6 GiB heap, inherited pilot under 180 seconds,
first refit and prediction fold under 240 seconds, 1800 seconds per
pass. Estimate 3–6 minutes each and under 4 MiB per tracked file.
Restart interrupted runs from scratch. Require matching normalized
records, receipts, scores and targeted checks. Reuse all observations.
No additional searches or runtime edits.
