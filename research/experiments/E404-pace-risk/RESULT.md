# E404 · Pace helped identify risk but did not make cuts safe

2027-01-01. **Keep the signal for independent checking. Reject the
adjustment.** On D025 June fit histories, adding 12 timing summaries
improved prediction of when changing a displayed estimate would hurt.
The fixed risk rule changed only six estimates. Two got worse and
one was already low or tied. Production and Moves only stay unchanged.

[Plan](plan.md) · [Results](train-results.json) · [Run](train.json)
· [Repeat](train-replay.json) · [Admission](train-receipt.json)

## Same displayed estimates and time control

B averages E315 direct forecasts across three games. H is the E321
plain history model. Consider changes to a lower displayed H. The
outcome is whether absolute error against the third pregame rating
increases. The control already sees both raw scores, their distances
from the displayed values, the time control and detailed move and
tactical features. Add the focal player's pace and clock reserves.
Hold entire groups with matching displays and time control out of
training together. No account ratings enter the predictions.

Of 10,000 general histories, 4,241 were eligible. 4,207 had usable
timing on all three games. A clock gain above the increment excluded
33 histories and one had an unsupported control. Full cuts would
have increased error on 2,507 of the 4,207 and tied on nine.
The Brier score fell from 0.23059 to 0.22115, a reduction of 0.00944
[0.00679, 0.01213]. Lower is better for this probability error.

| Correctly identify the riskier player | Pairs | Control | With pace | Gain in percentage points, 95% limits |
|---|---:|---:|---:|---:|
| Worse vs improved | 24,508 | 62.14% | 66.82% | +4.67 [3.25, 6.15] |
| Already low or tied vs improved | 20,096 | 63.20% | 68.33% | +5.13 [3.59, 6.81] |
| Worse vs improved, both raw gaps at most 10 | 3,424 | 62.06% | 65.86% | +3.80 [1.64, 6.01] |

The first two comparisons allowed 1,494 and 1,335 disjoint pairs
in 244 and 229 informative groups. All displayed fractions give
ties half credit. Pairs reuse players. The intervals reflect 5,000
draws of whole groups within held folds conditional on these fits.
No evidence of causation or general availability of clocks follows.

## A risk score is not a guarantee

Only allow the cut when predicted risk is at most 0.05. The
clock-free rule changed two general displays and hurt neither.
The timing rule changed one below 800, one at 800–999 and four at
1000–1399. The 800–999 change and one in the latter group hurt.
One displayed cut lowered a rounded tie. One raw estimate worsened.
Displayed beginner gains were 2.38 and −0.03 points, far from the
required 87.63 and 67.47. The group below 800 had only 63 players.
Do not infer calibration from so few low-risk cases.

The signal cleared both development checks. Next freeze both risk
fits on these supported June players and independently check the
unchanged comparison on player-disjoint D026 July histories. Use
no July results to choose features, thresholds or a rating model.
The July set has been used for other research.

## Verification and resume

Two sequential clean exports of `80f8720e` reproduced E400 inputs
and aggregate. They verified tag placement and decisions for 12,723
games and matched all source, fit, prediction, receipt and result
hashes. Each passed seven synthetic tests. Study stages took 185.4
and 188.6 seconds on one logical CPU. Four retained JSON files
total 187,053 bytes. The local ignored cache is 338,469 bytes per
pass. Each run stores it as `pace.json.gz` beside `run.json`,
bound by the compressed and decoded hashes in the record. Rerun
[the frozen protocol](plan.md#verify-and-resume) for a new pair.
No fresh downloads or engine searches.
