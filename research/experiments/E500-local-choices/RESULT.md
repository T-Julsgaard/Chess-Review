# E500 · Nearby forecasts do not improve the choice

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject the 128-neighbor rule.** Timed displayed error increased
0.93 points [0.50, 1.37] versus [E499](../E499-band-cost/RESULT.md)
and plain error rose 0.54 [0.11, 0.96]. Both versions retained
beginner gains. Neither preserved intermediate accuracy. The
timed policy did no better than redistributing its decisions
within comparable groups. No training tables were shipped.

## Comparison

For each of 10,000 general June histories use only training
players outside the held fold. Each training player's forecasts
also exclude their own fold. Find the 128 closest unrounded tuples
of three-game mean B, rank R and history H. Compare the same
upward, downward and unchanged options as E499, using the query
player's proposed values and the neighbors' training outcomes.
Keep the extra intermediate loss penalty and half population,
half equal-band weights. Score predictions against exact pregame
rating before game three. Actual player bands never enter lookup.

Beginner gains are points saved in mean absolute error against B,
requiring 87.63 and 67.47 displayed points. Intermediate gains
are against R and must be nonnegative. Further cuts begin at or
below target.

| Display forecast | Below 800 | 800–999 | 1000–1399 | 1400–1799 | Overall error | Further cuts B / R |
|---|---:|---:|---:|---:|---:|---:|
| Timed E499 | 160.98 | 84.07 | −7.25 | −3.98 | 171.32 | 1,268 / 466 |
| Timed local | 155.43 | 83.26 | −10.12 | −5.09 | 172.25 | 1,209 / 443 |
| Timed local, no penalty | 172.10 | 112.73 | −14.17 | −12.31 | 174.55 | 1,135 / 1,034 |
| Timed distance on R only | 156.22 | 83.50 | −8.59 | −4.50 | 171.82 | 1,212 / 505 |
| Timed equal neighbor weights | 27.78 | 20.03 | −0.31 | −1.56 | 171.56 | 1,106 / 36 |
| Plain E499 | 157.02 | 77.01 | −7.79 | −4.78 | 174.71 | 1,339 / 500 |
| Plain local | 150.67 | 77.18 | −10.35 | −5.10 | 175.25 | 1,252 / 460 |

The primary timed raw gains were 158.15, 84.50, −10.15 and
−5.02. Plain raw gains were 155.73, 79.01, −10.47 and −5.13.
Both passed 90.05 and 68.73 required in the two beginner bands.
Timed R had already improved on B, so the intermediate gains
against B alone were still positive at 1.69 and 5.31 displayed
points. The plain model worsened 1000–1399 error even against B.

## How comparable are the neighbors?

The radius is the distance to the 128th training history in the
three-dimensional forecast space. Effective count is squared
total weight divided by sum of squared weights. Shares are the
unweighted fraction of neighbors rated below 1000. All three are
averages over the query band. The last column compares timed mean
display error against E499, with positive values favoring local.

| Query rating | Radius | Effective count | Neighbors below 1000 | Gain vs E499 [95% interval] |
|---|---:|---:|---:|---:|
| Below 800 | 131.8 | 50.2 | 41.6% | −5.56 [−16.67, 6.35] |
| 800–999 | 99.5 | 61.4 | 25.6% | −0.82 [−4.92, 3.36] |
| 1000–1399 | 74.3 | 94.6 | 7.6% | −2.86 [−3.92, −1.76] |
| 1400–1799 | 64.0 | 116.5 | 1.3% | −1.11 [−1.64, −0.61] |

Even for players rated 800–999, nearly three quarters of neighbors
were rated at least 1000. The comparison cannot determine whether
this comes from population mix, overlapping move quality or the
distance metric. Intervals use 5,000 within-band paired player
draws with fits held fixed. Only 63 histories were below 800.

## Changes and harm

Moving upward from R helped 793 and hurt 356 across 1,151 timed
raises. At 1000–1399 all 60 raises hurt. The 683 reductions there
helped 273 and hurt 408. At 1400–1799 all 146 reductions hurt.
Against B, the rule removed 690 of 1,654 inherited further cuts
and added 245. There were 294 cuts from rounded ties against B
and 115 against R. The numbers losing at least 100 points grew
from 867 to 877 versus B and from 319 to 399 versus R.

Within identical displayed actions and R, clock support and held
fold, 1,058 of 2,282 timed changes were movable. The actual gain
against R was 1.94 points versus 2.00 expected after reassignment.
At 800–999 it was 64.63 versus 65.50 over the full group with
103 movable changes. At 1000–1399 and 1400–1799, the differences
from expectation were +0.02 and −0.09 points. Plain overall gain
was 1.71 versus 1.52 expected, with 1,220 movable changes. No
below-800 contrast reached 100 movable changes.

## Decision and replay

Close this local lookup approach. The next comparison should
test whether move-level information lost in the three summary
forecasts can distinguish mistaken reductions. First assess
held ordering at fixed available actions, using the existing
E414 move and timing features with training-only labels. Keep
R and E499 as controls and measure whether improvements come
from fewer changes. Do not select neighborhood size on this set.

[Main](train.json) and [replay](train-replay.json) reproduced
the E499 proof and predictions at frozen revision
`cac2e8770b0fa7ea56bce2aa4762fd73ef6ae878`, run
`4e6dd924d5f24600868be15021b5789c`. They used 110.615 and 109.197
seconds on one logical CPU. [Receipts](train-receipt.json),
results and normalized records matched. The four JSON files total
456,532 bytes. All 747 tests and source and engine checks passed.
No protocol deviations, evaluation data, downloads, engine work
or production changes.
