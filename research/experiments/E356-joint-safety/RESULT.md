# E356 · Joint safety signals

2027-01-01 · [Locked design](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Retain B.** The proposed screen cannot reach the beginner goals
even with perfect knowledge of when the planned cut would help.
Agreement between the two models plus positive predicted benefit
left just 12 of 45 players below 800 and 77 of 322 at 800–999
eligible. Of 263 eligible players in total, accepting everyone
would have lowered 61 already-low estimates on the raw scale.

## Limits before learning a safety rule

B averages E315 direct over three games. For eligible cases move
only as far as the higher of E321 H and E344 P. Suppose every
player's actual rating were known, harmful cuts could be skipped
and every beneficial cut could stop exactly at the rating.
The following bounds apply only to this direction, candidate
pool and maximum change. Actual scoring never uses this shortcut.

| Band | Required gain | Best possible before blocking | Best possible after joint blocking | Held-out gain |
|---|---:|---:|---:|---:|
| Below 800 | 98.71 | 42.78 | 24.45 | 24.45 [5.14, 47.33] |
| 800–999 | 67.79 | 29.49 | 11.24 | 11.27 [6.55, 16.57] |

The bound after blocking uses all calibration labels. Held-out
rules lack their own fold's examples, so they can allow more actions.
The two reported held-out gains fall far below half the improvement
from H. Adjusting only the veto cannot solve this shortfall.

## Transferring a safety rule

Block a query when another eligible case with an unsafe cut had
equally strong or stronger evidence on every included dimension.
On all 2,317 calibration players every unsafe case blocks itself.
Use four folds to evaluate the fifth to see what happens on other
players. All three rule families use exactly the same proposals.

| Evidence | Full sample cuts | Held-out cuts | Further raw / displayed | Gain below 800 | Gain 800–999 |
|---|---:|---:|---:|---:|---:|
| Predicted danger | 14 | 20 | 1 / 1 | 4.94 | 4.25 |
| Also agreement size | 28 | 35 | 2 / 2 | 24.45 | 9.86 |
| Also predicted benefit | 40 | 49 | 5 / 5 | 24.45 | 11.27 |

For the joint rule, unsafe cuts occurred in four folds. All five
cases were the sole blocking examples for their own scores.
Two were at 1000–1399, three at 1400–1799. The corresponding
raw gains were +0.30 [−1.23, 1.81] and −0.14 [−0.50, 0.19].
At 1400–1799 displayed error rose from 138.73 to 138.93. Overall
below 2000, error fell 0.70 [0.09, 1.30]. Gains are in points
against B. Intervals use 5,000 fixed-mix player draws without
refitting. These are development results on repeatedly used data.

After the admission correction below, the two runs at `d639702f`
took 22 and 21 seconds and matched control tables, rules, input
proofs, receipts and results. No new searches or production changes.

## Admission correction before analysis

The first main export at `94035848` stopped at study.mjs line 60
during provenance verification. The checker required E344's
training record to contain the E336 danger model. Neither forecast
was fitted using the other. The failure preceded calibration
forecasting, intervention or scoring. No analysis results were read.

Verify the complete parent set of each record independently. Both
use E325 features and E321's baseline. E344 also uses E325's
residual. Check each forecast's own compressed and decoded archive
against the corresponding matched training record. A regression
test rejects missing, additional and mismatched dependencies.
Keep the original design, sample, decisions and gates unchanged.
Repeat both stages on new exports.
