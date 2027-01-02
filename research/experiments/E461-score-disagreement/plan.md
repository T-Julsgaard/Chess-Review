# E461 · Does disagreement identify unreliable estimates?

2027-01-02 · D025 June development · [E460](../E460-combined-scores/RESULT.md)

## Account matches

Reproduce the E452–454 and E460 hashes including the held-player folds.
Use the same 29,385 games, 9795 histories and one E324 pair per
eligible player. Preserve both general samples, extra beginners and
starting bands. On Peers reconcile half matches to the rounded
account as retained plus newly matched, RMS matches as retained plus
lost. Also count repeats within each three-game history. A match here
means rounded to the same 50-point grid, which may differ from the
exact account number. Separately count displays equal to the exact
header, raw equality within 1e−9 and raw distance within one point.

For new matches with strictly opposite raw deviations from the exact
header, reflect the learned deviation to the RMS side, preserving its
size. Count a cancellation-dependent match only if the resulting
midpoint stops matching. Separate opposite but still matching, and
all other cases. Cross with exact raw equality versus rounding-only
agreement. Also count new matches where neither endpoint matched.
Opposition and rounding may both matter. The reflection is a
diagnostic counterfactual, never a scoring rule.

## Does disagreement predict a mistake?

For the same Peers and account-free performance percentile from E460,
flag a game if its two raw forecasts differ by at least 100 rating
points or 10 percentile points respectively. Flag a pair if either
game is flagged. Use only its own scores to flag a game. No account
in the percentile. Evaluate against tactical ordering, not long-term
rating. Preserve ties in the full denominators with half credit.
Also report wrong orders and ties separately.

To distinguish disagreement from a small displayed winning margin,
compare the half blend's wrong-order rates between flagged and quiet
pairs at identical absolute displayed gaps in the same starting band
and sample. Omit ties in this conditional check only. Weight each
stratum by flagged count times quiet count divided by total count.
Report overlap, unadjusted rates and adjusted flagged minus quiet
rates. For general fit and calibration separately draw 5000 player
bootstrap samples with replacement within each band, re-forming overlap strata.
Omit intervals if either matched group has fewer than 40 players,
a draw lacks overlap or percentiles coincide. Use zero-based ranks
124 and 4874 and successive seeds from 461 in output order. Require
both lower limits above zero to pursue an uncertainty marker on the
given display. This observational comparison cannot label any
individual estimate as wrong.

## Prespecified bounded combination

Test a single rule for each display. Start at RMS. Take half the
learned minus RMS difference, capped at ±50 rating or ±5 percentile
points before rounding. This continuous rule remains nondecreasing
in either score and limits the influence of a conflicting score.
No tuning of the cap. Keep E460's checks against RMS on all pairs
including every flagged pair, all 64 incomplete 1400–1799 calibration
pairs and both exceptional intermediate subsets. Use the same E452
5000-draw paired change intervals. Require improvement with strictly
positive lower limits at 800–999, nonnegative agreement below 800,
on incomplete 800–999 and all, incomplete and exceptional in both
intermediate bands in both general samples. Also require no new
strict reversal where both endpoint displays were right, no aggregate
increase in flat histories, and for Peers no increase in rounded
account matches over RMS in the combined general samples. Count
individual gains, losses and ties. Extras cannot reverse a failure.
Only consider an independent follow-up on a pass.

## Execution

Run `./research/experiments/E461-score-disagreement/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Two independent clean exports,
one logical processor, 6 GiB heap, inherited pilot under 180 seconds,
1800 seconds per pass. Estimate 1–3 minutes each and under 4 MiB per
tracked file. Restart interrupted runs from scratch. Require matching
normalized records, receipts, scores and targeted checks. Reuse
all observations. No additional engine time, later data, browser
latency claim, strength or production changes.
