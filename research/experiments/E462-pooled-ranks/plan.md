# E462 · Combine game ranks before comparing with peers

2027-01-02 · D025 June development · [E460](../E460-combined-scores/RESULT.md)
· [E461](../E461-score-disagreement/RESULT.md)

## Why

E460 combined two already converted Peers ratings. The average of
two ranks has a different distribution from either constituent.
Test one ordinal combination that ranks every comparison game by
the same rule as the query. Use the same two quality curves and no
new features. This differs from E330's top-three-drop mixture and
E460's average of two account-conditioned ratings.

## One score, two displays

Reproduce the E452–454 and E460 hashes and hold out all three games
of each general fit player together in the same five folds. For each
fold and the full reference used by calibration and extra beginners,
compute unweighted RMS and learned quality midranks in that reference.
For a query or a peer, add the two integer counts of strictly smaller
values plus the two counts of smaller-or-equal values. Divide the sum
by four times the number of reference games and scale to 0–100. This
is the mean of the two unconditional percentiles. Use the common
integer numerator for consistent ties. Verify agreement with the E460
continuous mean to 1e−9. No preference for either curve, no tuning.

* Peers compares this single score with the same score on all
  reference games. Keep the 200-point Gaussian, midrank, original
  effective-side shrinkage, conversion, E313 softening and actual
  pregame rating. Use the E452 checked batch implementation.
* Account-free performance gives the unweighted percentile of the
  score in the collection of reference scores before rounding. Keep
  account rating out of this comparison. Monotonicity should preserve
  raw order, allowing ties when no reference games separate scores.
  Report exact E460 midpoint rounding differences and any unrounded
  strict reversals. No change to the shipped Moves only Elo.

## Prespecified comparisons

Reuse the E460 development screens on each display, plus E461's
Peers match check. Compare with RMS on the same E324 player contrasts,
half credit for ties. Require strictly positive 800–999 gains with 95%
lower limits above zero in general fit and calibration, nonnegative
changes below 800, incomplete 800–999 and all, incomplete and
exceptional comparisons in each intermediate band in both samples.
No new strict reversal where both endpoint displays were right, no
aggregate increase in flat histories and no increase in rounded
account matches for Peers in the combined general samples versus RMS.
Display changes from E460 half and from RMS separately. Also report
agreement, visible changes, games equal to the exact header, counts
of repeated rounded account matches and the number of previous half
matches that persist. Preserve all 64 incomplete 1400–1799 calibration
contrasts. No rescue by the extra beginners. E452 intervals use
5000 paired player draws with seeds starting at 462 in report order,
omitted below 40 or for degenerate limits. A pass would justify
independent follow-up only.

## Execution

Run `./research/experiments/E462-pooled-ranks/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Two independent clean exports,
one logical processor, 6 GiB heap, inherited pilot under 180 seconds,
1800 seconds per pass. Estimate 1–3 minutes each and under 4 MiB per
tracked file. Restart interrupted runs from scratch. Require matching
normalized records, receipts, scores and targeted checks. Reuse
all observations. No additional engine time, later data, browser
latency claim, strength or production changes.
