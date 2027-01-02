# E415 · Smaller changes preserve the count of further cuts

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Stop trying to meet the beginner targets by blending the E414
scores with their baseline alone.** Even perfect individual selection
cannot reach either target. A 50-point limit removes 100-point losses
by construction but still lowers 1,654 already-low or tied displays
in the timed version. No rule tested here passes the release checks.

## Where the improvement comes from

For each of 10,000 general June fit players, compare to B, the mean
of three E315 estimates. The reference is the exact blitz rating
before game three. E414 plain learns ranks without clock readings.
Pace adds elapsed-time and reserve information where supported.
Values are reductions in mean absolute displayed error, in rating
points. Each directional column keeps B for the opposite direction
and uses the full group denominator. A negative number means harm.

| Rating | Plain down | Plain up | Pace down | Pace up | Pace combined | Pace one step |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | +40.48 | −22.22 | +46.03 | −19.84 | +26.19 | +12.70 |
| 800–999 | +32.49 | −22.51 | +38.95 | −20.33 | +18.63 | +8.60 |
| 1000–1399 | +22.09 | −13.44 | +25.20 | −13.40 | +11.80 | +9.31 |
| 1400–1799 | −6.75 | +14.21 | −6.21 | +16.60 | +10.40 | +7.50 |
| 1800–1999 | −20.01 | +27.10 | −21.22 | +29.18 | +7.96 | +4.02 |
| 2000–2499 | −18.05 | +28.59 | −18.48 | +30.48 | +12.00 | +6.00 |
| All | +0.16 | +8.07 | +1.33 | +9.68 | +11.01 | +7.42 |

The intermediate bands pull in opposite directions. In the lower
one, reductions helped overall. In the upper one, increases supplied
all the net gain. These are groups defined by the true rating,
unavailable when scoring. A rule picking a direction by that rating
would leak the target.

## Harms hidden by a 100-point threshold

Gross harm sums increases in absolute error and divides by all 10,000
people. Other people's improvements cannot cancel these losses.
Limits are 95% paired player intervals from 5,000 fixed-mix draws.

| Method | Mean net gain | Gross harm | Worse | At least 100 worse | At least 100 better | Further low cuts |
|---|---:|---:|---:|---:|---:|---:|
| Plain | 8.24 [7.02, 9.49] | 20.10 [19.42, 20.76] | 3,166 | 791 | 1,344 | 1,672 |
| Plain one step | 5.90 [5.10, 6.71] | 14.39 [13.96, 14.82] | 3,039 | 0 | 0 | 1,672 |
| Pace | 11.01 [9.72, 12.34] | 20.48 [19.80, 21.16] | 3,120 | 870 | 1,571 | 1,654 |
| Pace one step | 7.42 [6.63, 8.26] | 14.02 [13.57, 14.45] | 2,966 | 0 | 0 | 1,654 |

Of 3,120 pace losses, 2,250 were smaller than 100. They accounted
for 10.78 of the 20.48 gross harm points. The one-step limit reduces
gross harm by about 32% while sacrificing about 33% of the net gain.
It preserves the direction of every visible cut. No safety guarantee
follows from eliminating the largest individual changes.

If we knew the target and stopped every cut starting at or below it
on either scale or tying the rounded rating, pace would save 22.95
overall. Its beginner gains on display would still be 26.19 and
18.63. Knowing exactly which existing low scores to protect would
not solve the shortfall.

## Best possible combination with hindsight

Allow a different score for each player anywhere between the minimum
and maximum of B and the selected estimates. The best feasible answer
is the true rating clamped to this interval. The same choice is optimal
on the nearest 50 grid. H denotes the earlier E321 plain history score.
The last column counts at least how many players require a value
outside the B, plain and pace interval, even with perfect selection.

| Group and scale | Required gain | B + plain | B + pace | All three | Add H too | Minimum outside three |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 displayed | 87.63 | 40.48 | 46.03 | 52.38 | 180.16 | 5 of 63 |
| 800–999 displayed | 67.47 | 32.87 | 39.19 | 43.20 | 155.96 | 19 of 363 |
| Below 800 raw | 90.05 | 42.01 | 47.04 | 53.96 | 185.18 | 5 of 63 |
| 800–999 raw | 68.73 | 33.88 | 40.87 | 44.96 | 161.96 | 18 of 363 |

Adding H supplies enough numerical range. These upper bounds do not
identify whom to change. Check next whether a score that increases
with each of the four forecasts could use that room while preserving
every already-low estimate. Keep the two individual rank signals
distinct. No new point estimate or threshold selected here.

## Verification

Two clean exports of `a9f4a994` reproduced E414 June model bytes,
inputs, full metrics and held predictions. Seven synthetic tests
passed per export, including exhaustive checks of both hindsight
bounds. Times were 84.23 and 84.42 seconds on one logical CPU. Four
JSON files total 248,828 bytes. Each ignored held cache takes
434,897 bytes under `research/runs/E415/b02d127305b54f42a0d2ddee917540f2`.
[Rerun](plan.md#reproduction) with the pinned E410 cache. Only
63 people below 800 and repeated June analysis limit inference.
No July data, training changes, searches or production changes.
