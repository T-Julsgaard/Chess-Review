# E352 · Smaller cuts reduced some overshoots but failed the protections

2027-01-01 · [Design](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Retain B**, the three-game mean of E315 direct. There was no
qualifying pair of thresholds among 25 combinations, even after
removing the individual veto. This held on the full June calibration
sample and in all five four-fold fits, for both training objectives
and both ways of scoring the increments. The strict policy left all
2,317 players unchanged. Ties with B from doing nothing are
insufficient for a positive decision.

## Why reducing an adjustment helps only sometimes

A 300-point cut can overshoot. Taking 50 points instead may help.
If the original estimate was already low, both cuts move it farther
from the target. For example, among the same 58 players rated
1000–1399 assigned a 300-point cut by the plain E345 model, the
incremental rule at zero base kept 16 large cuts and reduced 42.
It reduced harmful raw overshoots from 26 to 18. All 22 original
cases with an already-low or tied estimate on either scale still
received a cut. Deferring the 42 instead left four such cases.

The corresponding protected model assigned a 300-point cut to 21
players in this band. Nine stayed at 300, ten moved less, two were
deferred. Harmful overshoots went from nine to six and veto cases
from eleven to ten. These are small, selected groups. The following
table includes everyone in each band.

## Effect of the extra checks

The protected model with both base thresholds fixed at zero is a
diagnostic. Each column reports weighted mean absolute error against
the first recorded blitz rating. Winner uses the original winning
utility at each step. Incremental checks each additional step.
The last column reports the paired incremental gain over winner
with a 95% interval.

| Group | B | E345 proposal | Winner | Incremental | Gain over winner |
|---|---:|---:|---:|---:|---:|
| Below 800 | 395.3 | 265.1 | 278.4 | 292.9 | −14.44 [−28.89, −3.33] |
| 800–999 | 294.6 | 253.6 | 256.5 | 257.3 | −0.79 [−4.40, 2.93] |
| 1000–1399 | 161.1 | 169.1 | 167.4 | 166.2 | +1.21 [0.13, 2.37] |
| 1400–1799 | 138.5 | 141.2 | 141.2 | 140.2 | +0.95 [0.03, 1.99] |
| Below 2000 | 169.1 | 164.0 | 164.2 | 163.7 | +0.51 [−0.19, 1.24] |

Across all players the incremental rule at zero made 299 cuts,
43 further raw reductions and 57 further displayed reductions.
Winner made 308, 45 and 59 respectively. Deferring when a step
failed still left 33 raw and 46 displayed further reductions.
All 25 primary threshold combinations missed the 800–999 goal.
Of these, 23 lost on raw error at 1000–1399 and 16 at 1400–1799.

On 868 weighted-by-design comparisons within the same protected
winner size and score bin, first-step utility ranked safer cases
higher only 43.9% of the time against 50.6% for winner utility.
For harmful raw overshoots the corresponding prefix score reached
53.7% against 46.1% across 742 comparisons. On display it reached
44.1% against 37.5% across 544. These comparisons share players.
They do not represent independent observations.

## Verification

The two exports at `94035848` matched E345 control rules and effects,
receipt, provenance and aggregate hashes. They took 32 and 33 seconds
on one CPU. Paired intervals use 5,000 fixed-mix draws without
refitting. These are reused June development observations. No new
searches, evaluation panels or production changes.
