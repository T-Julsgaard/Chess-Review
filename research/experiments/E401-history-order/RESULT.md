# E401 · The beginner improvement mostly came from the scale

2027-01-01. **Do not recalibrate E321 plain alone or use it as
a cap.** On D025 June fit players, keeping half its gains in both
beginner groups requires at least 364 further cuts of low or tied
displays for any nondecreasing replacement. A nondecreasing cap
on the three-game E315 average requires at least 168. These are
lower bounds, even allowing hindsight and ignoring raw safety
and intermediate average errors.

[Plan](plan.md) · [Results](train-results.json) · [Run](train.json)
· [Repeat](train-replay.json) · [Admission](train-receipt.json)

## What changes when we hold ranks or values fixed?

Compare the three-game E315 average B to E321 plain H. Both are
research forecasts from the same SF19 evidence. Swap the two
lists of raw values while holding one ordering fixed. All 10,000
general forecasts in each list were distinct before rounding.
Use each ordering on each list, then round. Average the effect of
changing order first and second. Positive points mean smaller
absolute error against the third pregame rating. The estimates
of the two components add before rounding.

| Group | Display gain | From ordering, with 95% limits | From changing values |
|---|---:|---:|---:|
| Below 800 | +175.27 | −7.02 [−23.68, 10.84] | +182.29 |
| 800–999 | +134.94 | +4.34 [−3.07, 11.83] | +130.61 |
| 1000–1399 | −18.37 | −0.26 [−2.73, 2.25] | −18.11 |
| 1400–1799 | −44.21 | +0.10 [−2.02, 2.21] | −44.31 |
| Below 2000 | −12.63 | −0.08 [−1.55, 1.38] | −12.55 |
| All | −1.79 | −0.54 [−1.93, 0.88] | −1.24 |

The raw ordering terms were −4.02 and +5.66 in the two beginner
bands. Assigning B values by H rank lowered 1,832 already-low or
tied displays, assigning H values by B rank lowered 1,865, and
H itself lowered 1,977. Neither swap is a one-player estimator.

## Can H tell beginners and intermediate players apart?

Correct raw ordering of all cross-group pairs, with half credit
for ties. The change and paired 95% limits are percentage points.

| Beginner vs intermediate | B | H | Change |
|---|---:|---:|---:|
| Below 800 vs 1000–1399 | 91.05% | 90.59% | −0.45 [−2.09, 1.15] |
| Below 800 vs 1400–1799 | 98.13% | 97.91% | −0.23 [−0.93, 0.49] |
| 800–999 vs 1000–1399 | 79.11% | 80.21% | +1.10 [−0.11, 2.35] |
| 800–999 vs 1400–1799 | 94.51% | 95.18% | +0.67 [0.09, 1.27] |

The weakest separation remains at 800–999 versus 1000–1399.
The small positive interval against the upper middle group is
one of four descriptive comparisons. Intervals use 5,000 paired
player draws per comparison. Exchange limits hold both score
sets and the assignments fixed. These are development results
on an exposed sample with only 63 general players below 800.

## Even the best recalibration under perfect protection

Maximize the displayed gain for each row of this table separately.
Pool equal H, enforce nondecreasing output and protect every
general display at or below its exact target. A cap cannot raise B.
The replacement also has to assign sufficiently high values to
everyone ranked above a protected player. It can therefore do
worse than leaving B alone even with hindsight.

| Group | Required gain | Best replacement | Best cap | Minimum further cuts, replacement / cap |
|---|---:|---:|---:|---:|
| Below 800 | 87.63 | −188.10 | 3.97 | 65 / 16 |
| 800–999 | 67.47 | −163.56 | 0.96 | 364 / 165 |
| Combined | 70.45 | −167.46 | 1.13 | 352 / 168 |

The first three columns are points per beginner. The last column
counts affected players **across all 10,000** if the gain were
required and the protection relaxed. Each bound follows from
maximizing total gain less a fixed penalty per further cut. Take
the largest bound for each family. The combined row can be weaker
because it lets one group compensate for the other. The dynamic
program proves the protected optima. The cut counts are necessary,
not necessarily attainable. They do not cover a different ordering
or a predictor that also makes independent use of B.

## Verification and next step

Two clean exports of `1f6f4a47` matched E400's inputs, estimates
and aggregate, then produced identical evidence in 45.4 and 44.9
seconds for the study stages on one logical CPU. Seven synthetic
tests per export included brute-force optimization checks. Pair
counts matched direct enumeration. Four retained JSON files total
135,318 bytes. [Rerun](plan.md#reproduction) at the frozen revision.
No production change or new game collection.

Next test whether a model trained specifically on hard comparisons
can distinguish beginners from 1000–1399 players when B gives them
the same display. Keep the tests player-disjoint and check whether
any improvement identifies safe corrections in the general sample.
