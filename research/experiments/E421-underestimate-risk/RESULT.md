# E421 · Fewer cuts, too much beginner benefit lost

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Run](train.json) · [Replay](train-replay.json) · [Permission](train-receipt.json)

**Reject the extra penalty.** Predicting an already-low rank estimate
separately suppressed most switches. It left fewer intermediate
players with further reductions, while missing the 800–999 target.
The full risk model was less accurate than the score-only control
on the timed opportunities.

## Does the additional information predict risk?

Use the same 10,000 general June histories as [E418](../E418-switch-benefit/RESULT.md).
The switch is eligible only when the displayed E321 history estimate H
is lower than both the mean B of three direct E315 forecasts and the
E414 rank estimate R. The risk event is displayed R at or below the
exact blitz rating before game three. On these players switching to H
necessarily increases absolute error.

| Rank | At risk / eligible | Score-only Brier | Full Brier | Improvement [95% limits] | Score-only / full log loss |
|---|---:|---:|---:|---:|---:|
| Timed | 1,676 / 3,519 | 0.24125 | 0.24547 | −0.00422 [−0.00680, −0.00156] | 0.67524 / 0.68451 |
| Plain | 1,682 / 3,566 | 0.24317 | 0.24561 | −0.00244 [−0.00511, 0.00015] | 0.67926 / 0.68481 |

Lower Brier and log loss are better. The paired limits use 5,000
player draws conditional on the fitted predictions. Among the 102
timed opportunities the full model assigned less than 25% risk,
the mean prediction was 21.56% and the observed rate was 33.33%.
Neither timed model assigned any opportunity less than 10% risk.
This test asks whether the extra features predict errors remaining
after the rank fit. Timing can still help predict rank itself.

## Does the extra penalty improve estimates?

Subtract estimated risk from E418's weighted predicted benefit per
point. Switch only if the result is positive. Both new policies start
with the same E418 benefit within each row pair. Only the extra
risk estimate differs. The stored key `natural` denotes score-only,
`protected` denotes full. Gains are reductions in mean absolute
display error vs B. Further cuts are relative to R across all bands.

| Timed policy | Below 800 | 800–999 | 1000–1399 | 1400–1799 | All | Switched | Further cuts |
|---|---:|---:|---:|---:|---:|---:|---:|
| E418 weighted | 146.70 | 71.23 | 5.45 | 8.38 | 10.97 | 637 | 200 |
| Extra score-only penalty | 107.81 | 35.83 | 9.18 | 10.03 | 11.22 | 235 | 66 |
| Extra full penalty | 102.25 | 42.26 | 9.22 | 9.81 | 11.33 | 279 | 77 |

The full penalty removed 358 switches, 123 of which were further
cuts. Further cuts were 31.4% of switches before and 27.6% after.
It reduced the total more than it improved selection. Of the 279
remaining switches, 122 increased error, including 79 by at least
100. There were 97 improvements of at least 100. Against B the final
model still lowered 1,693 already-low or equal displays.

Among the 493 already-low or equal timed R displays at 1000–1399,
60 fell further, down from 139. Additional error across all 493 fell
from 45.13 to 18.46 [13.79, 23.53]. Among 2,848 at 1400–1799, 14
fell further, down from 56. Mean additional error fell from 2.90 to
0.84 [0.35, 1.44]. Across the full intermediate bands, the timed
policy cost 2.59 and 0.58 display points versus rank alone.

The primary raw gains were 105.08, 43.99, 9.09 and 9.56 versus B.
The plain full penalty saved 94.32, 28.74, 5.52 and 6.69 on display
and 98.82, 30.20, 5.21 and 6.59 raw. It left 73 further display cuts
versus R. Neither arm reached 67.47 displayed or 68.73 raw at 800–999.

## What this rules out

No cutoff on any adjusted score met the beginner and intermediate
requirements together. The [E420 bound](../E420-switch-limits/RESULT.md)
on the raw 800–999 gain while preserving the upper intermediate mean
was 45.58 for the timed full penalty and 48.10 for score-only.
The original was 44.94. Any common monotone fraction on the new
timed full score retaining both beginner gains would require at
least 79 further intermediate display cuts and 115 raw. These are
separate lower bounds on June data. Below 800 still has only 63
players against the 100-player requirement.

A separate risk penalty did little to change the ordering that matters.
Next test a different action. Quantify whether upward adjustments
where R is too low could recover the intermediate loss while keeping
the original beginner gains. Establish a ceiling using existing
held scores before fitting anything. Keep the individual harm counts
separate so gains for other players cannot hide additional cuts.

## Verification

Two clean exports of `7b9f746b` reconstructed E418 predictions, inner
proofs, timing and decision caches and E420 results. All logistic fits
met the gradient tolerance. Synthetic tests checked score-only
isolation, label independence in nested fits, missing clocks and
the penalty. All 215 related tests, source verification and packaged
engine checks passed. Both runs matched on receipts, models' digests,
held predictions and results. Times were 123.30 and 124.31 seconds
on one logical CPU. Four JSON files total 268,958 bytes. The two
773,004-byte caches remain under ignored storage at
`research/runs/E421/6eae3d93b1d34ad5bdac48f42426335c`.
[Rerun](plan.md#reproduction) from the E410 timing cache.
No July data, new engine searches or production changes.
