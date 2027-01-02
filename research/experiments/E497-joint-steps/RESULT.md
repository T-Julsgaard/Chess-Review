# E497 · Reversing early cuts overestimates players at 1000–1399

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject the joint rule.** It prevented 1,421 of 1,654 inherited
reductions of an already-low timed estimate. It also raised 749
estimates relative to rank at 1000–1399, worsening 723. The average
displayed error fell by 1.82 points versus [E493](../E493-step-benefit/RESULT.md),
while error at 1000–1399 rose 15.89 points.

## Two stages

Use the same 10,000 general June histories and exact pregame rating
before game three. B averages the three E315 forecasts, R is E414
rank. When B exceeds R predict the benefit of each 50-point step
down to R. A same-display gap has one raw decision. If the entire
path is accepted or B is already lower, use the E493 forecast T
from R toward history. Otherwise stop before the first unsupported
step. Each training player's forecasts exclude their fold and
the evaluation fold. No actual rating enters a prediction.

Beginner gains are points saved in mean absolute error against B,
requiring 87.63 and 67.47 displayed points. Intermediate gains are
relative to R and must be nonnegative. Further cuts begin at or
below target, reported separately against B and R with overlap.

| Timed display | Below 800 | 800–999 | 1000–1399 | 1400–1799 | Overall error | Further cuts B / R |
|---|---:|---:|---:|---:|---:|---:|
| E493 | 151.46 | 79.94 | −4.82 | −2.17 | 173.48 | 1,820 / 434 |
| Joint | 149.87 | 75.81 | −20.71 | +1.45 | 171.67 | 394 / 429 |
| Equal player weights | 148.29 | 65.48 | −24.32 | +3.15 | 172.40 | 292 / 359 |
| No extra low-cut penalty | 151.46 | 79.81 | −9.58 | −3.12 | 170.57 | 778 / 434 |
| Always accept same-display first stage | 149.87 | 76.09 | −20.64 | +1.40 | 171.66 | 399 / 434 |
| Stop at or above R | 24.60 | 14.77 | −15.80 | +3.57 | 172.36 | 233 / 0 |

Timed raw beginner gains were 153.32 and 76.43 versus 90.05 and
68.73 required. Raw intermediate gains were −20.95 and +1.45.
Against B, the 1000–1399 group lost 8.90 on display and 9.14 raw.
In the plain model, overall displayed error fell from 176.79 to
174.95. At 800–999 the plain joint rule missed both targets with
66.42 displayed and 67.78 raw. Its intermediate gains were −21.61
and +1.51 on display, −21.68 and +1.70 raw.

## Which changes were costly?

Separate the effect of stopping above R from accepting a step below
R using the same fitted policy. Contributions relative to R use
the entire band as denominator, adding before rounding. A change
that leaves absolute error tied is included in the raised count.

| Timed group | Raised / helped / hurt | Gain from raises | Gain from later decreases | Total gain vs T [95% interval] |
|---|---:|---:|---:|---:|
| Below 800 | 2 / 0 / 2 | −1.59 | +125.27 | −1.59 [−3.97, 0.00] |
| 800–999 | 23 / 0 / 23 | −3.86 | +61.04 | −4.13 [−5.79, −2.48] |
| 1000–1399 | 749 / 25 / 723 | −15.80 | −4.91 | −15.89 [−17.04, −14.72] |
| 1400–1799 | 1,438 / 862 / 571 | +3.57 | −2.12 | +3.62 [2.44, 4.87] |
| All | 3,011 / 1,662 / 1,343 | +1.83 | +0.69 | +1.82 [1.13, 2.52] |

The last column compares with T, including both changes and any
foregone later steps. Intervals use 5,000 paired within-band player
draws with fits held fixed. Only 63 histories were below 800.

At 1000–1399 the raises where E418 originally kept R cost 15.54
points across the whole band. Among former switches raises cost
another 0.26. Only five of 90 earlier further cuts in this band
were removed. At 1400–1799 the rule removed 658 of 802 earlier
further cuts. All 122 later decreases in that band increased error.

Relative to B, 233 inherited further cuts remained and 161 new
ones were added. There were 128 decreases from a rounded tie
against B and 119 against R. The number of players whose error
grew by at least 100 fell from 996 to 586 versus B, but rose
from 239 to 577 versus R. On raw values 302 inherited further
cuts remained, 2,141 were removed and 152 added. Plain displayed
results were 235 remaining, 1,437 removed and 223 added.

## Decision and replay

Check whether any two global thresholds on these fitted step
scores can retain both beginner targets and intermediate means.
Count remaining individual violations even under favorable
thresholds. Do not select settings from the diagnostic.

[Main](train.json) and [replay](train-replay.json) at
`6d634432590a4db866fb21bbafe2b93b30e42040`, run
`ab39d2be886743c5a60cadc71f03cc77`, matched the E493 proof and predictions,
[receipts](train-receipt.json), normalized records and results.
The runs took 79.386 and 78.354 seconds on one logical CPU. Four
tracked JSON files total 708,542 bytes. All 728 tests and source
and engine checks passed. No protocol deviations, evaluation
data, new engine searches or production changes.
