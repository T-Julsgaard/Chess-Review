# E437 · Does chronological order improve three-game strength estimates?

2027-01-02. Freeze this June development study before measuring.
[E436](../E436-game-consistency/RESULT.md) found more room to reduce
error with chronological scores even after protecting low estimates.
An arbitrary ordering could also separate similar histories. Test
real chronology against unordered and equally sized placebo models.

## Inputs and split

Use E436 admission and verified E415 controls on the 10,000 general
D025 June fit histories. Retain the first and third pregame ratings
as targets. Match the E415 training proof and three raw E315 direct
game scores in original order. B is their mean and H the frozen
E321 plain history forecast based on means and spans. E315 and
E321 were trained outside D025. Use E404's five existing held folds
based on displayed B, displayed H and clock control. Train only on
other folds. No E414 rank forecast enters a fit because predictions
from other folds could carry label information. Use timed R only as
an evaluation reference. No calibration or July histories, account
features, identity, game result, opponent information, selection flag
or full-sample normalization in the models.

## Fixed fits

Predict the third pregame rating minus B with E413 ridge regression,
training-only standardization, unpenalized intercept and penalty 0.05.
Add B back. Baseline inputs are B, H, the sorted single-game values,
their span and absolute difference between H and B. Chronological
inputs add last minus first, twice middle minus first and last, the
signs of last minus first, middle minus first and last minus middle,
and absolute second change minus absolute first change. Use all six
extra features together, without selection. Compare to 99 refits
after shuffling only the three values within each player independently,
including the held players, retaining B and H. Use all six permutations
with replacement via the E415 generator seeded at 437, sequential
draws in source order. The shuffles are negative controls. The games
need not be exchangeable, so this is not an exact randomization test.

Secondary analysis refits the two unshuffled models against the first
rating to check sensitivity to account changes over the sequence.
Regroup by that target. The two targets share players. Neither
establishes long-term strength or exceptional performance.

## Gate and verification

Primary metric is overall paired reduction in mean absolute error
versus the unordered fit, raw and displayed at 50-point precision
against exact third rating. Report E415 bands separately, changes
against B and timed R and counts lowered from low or tied starting
points. Take the union of cuts at or below target and cuts from a
display tie. For each comparison resample whole players within the
reported group 5,000 times, generator seed 1437 in runner order.
Report sorted draws 126 and 4875. Intervals condition on predictions
and omit training uncertainty. Advance chronology for more research
only if both lower limits are positive, at most four shuffled refits
match or exceed each gain, and neither beginner nor intermediate
band loses on either scale. No deployment, no exporting a predictor.
All individual safety and support requirements remain in effect.
If this fails, seek evidence outside the order of three forecasts.

Run `./research/experiments/E437-chronology-signal/replay.ps1 -Revision <full freeze hash>`
from the root using the E281 verified source and E415 held cache.
Override with E281_SOURCE and E437_CACHE. Two independent clean
exports, one logical CPU, 6 GiB heap, 900 s and under 4 MiB JSON
each. Require synthetic tests, exact inherited results, serialized
prediction parity, matching fit and shuffle proofs, aggregate results
and normalized run records. Stop on mismatch. No network, engine
work, saved player predictions or production changes.
