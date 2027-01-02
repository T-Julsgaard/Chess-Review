# E429 · A beginner gain came at a cost to intermediate players

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Do not advance this change.** With the original training mix, extra
beginner examples in the decision to lower an estimate saved 5.52
points of mean absolute error at 800–999 but cost 1.51 at 1000–1399.
The timed model avoided 40 further reductions of estimates already
at or below the exact rating and introduced 38 others. A net change
from 200 to 198 misses most of what happened.

## What the extra examples taught the decision model

We held the original [E414 rank](../E414-single-player-rank/RESULT.md)
estimate R fixed and changed only the training examples for the
[E418 switch](../E418-switch-benefit/RESULT.md). It can replace R
with H, the lower E321 history estimate, when H displays below both
R and B, the average of three E315 forecasts. The original, fixed
mix, expanded and reweighted versions made decisions for the same
10,000 general June histories. The 445 supplements only entered
training. Seven lacked usable clocks.

The five overlapping training sets each had 51–66 eligible extra
players starting below 800 and 237–278 starting at 800–999 in the
timed model. In each set H would have helped every eligible extra
player below 800. In the next band, it would have hurt 22–28,
including 1–3 already at or below target. The original general sets
had 41–54 and 209–270 eligible beginners respectively. Counts are
per training set and cannot be summed as unique players.

## Primary comparison

Points saved against the original timed switch. Positive values mean
lower absolute error against the exact blitz rating before game three.
Intervals are conditional on fitted predictions, using 5,000 paired
player draws. The model displays estimates rounded to 50 points.

| Rating | Players | Displayed gain [95% limits] | Raw gain | Better / worse | Better / worse by at least 100 |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | +3.97 [−16.67, +22.22] | +3.40 | 5 / 2 | 5 / 2 |
| 800–999 | 363 | +5.52 [+0.97, +10.36] | +6.07 | 22 / 13 | 17 / 7 |
| 1000–1399 | 2,902 | −1.51 [−2.66, −0.34] | −1.52 | 52 / 88 | 30 / 57 |
| 1400–1799 | 4,118 | +0.01 [−0.44, +0.46] | +0.03 | 17 / 12 | 12 / 10 |
| All | 10,000 | −0.21 [−0.64, +0.23] | −0.19 | 98 / 116 | 64 / 77 |

| Rating | Original → fixed switches | Added / withdrawn | New / avoided cuts of already low or equal R | Remaining such cuts |
|---|---:|---:|---:|---:|
| Below 800 | 47 → 50 | 5 / 2 | 0 / 0 | 0 |
| 800–999 | 178 → 189 | 23 / 12 | 0 / 0 | 2 |
| 1000–1399 | 352 → 350 | 69 / 71 | 25 / 21 | 143 |
| 1400–1799 | 57 → 52 | 12 / 17 | 12 / 17 | 51 |
| 1800–1999 | 3 → 2 | 1 / 2 | 1 / 2 | 2 |
| 2000–2499 | 0 → 0 | 0 / 0 | 0 / 0 | 0 |
| All | 637 → 643 | 110 / 104 | 38 / 40 | 198 |

Of the 198 remaining further cuts, 160 were common to both models.
Fifteen new cuts started at the rounded target, all at 1000–1399.
The tie and already-low categories can overlap. Relative to R, the
fixed mix cost 7.86 and 2.00 displayed points in the two intermediate
bands. Overall displayed error rose from 174.22 to 174.43.

## Examples and their weight

Displayed points saved against B. Fixed mix restores original switch
training weight within each starting stratum. Expanded adds examples
without reducing weights. Reweighted gives the same expanded total
weight per stratum to original players only. This controls for added
weight, though selection within a stratum can still differ.

| Training | Below 800 | 800–999 | 1000–1399 | 1400–1799 | All | Further cuts vs R |
|---|---:|---:|---:|---:|---:|---:|
| Timed original | 146.70 | 71.23 | 5.45 | 8.38 | 10.97 | 200 |
| Timed fixed | 150.67 | 76.75 | 3.94 | 8.40 | 10.77 | 198 |
| Timed expanded | 171.30 | 96.18 | −1.46 | 6.03 | 9.05 | 349 |
| Timed reweighted | 167.33 | 84.13 | 0.59 | 6.04 | 9.17 | 336 |
| Plain original | 157.02 | 64.70 | 1.01 | 4.54 | 7.61 | 224 |
| Plain fixed | 157.02 | 68.61 | −1.03 | 4.57 | 7.19 | 226 |
| Plain expanded | 171.30 | 90.88 | −6.67 | 0.37 | 4.70 | 427 |
| Plain reweighted | 168.92 | 80.16 | −3.99 | 1.76 | 5.60 | 385 |

At expanded weight, the timed examples saved 12.05 [6.12, 18.17]
points at 800–999 relative to reweighting alone, but cost 2.05
[0.42, 3.70] at 1000–1399. None passed the improvement or safety
requirements. Below 800 there were only 63 evaluation players against
the required 100. Repeated June exploration and shared training sets
limit interpretation. These intervals omit variation from retraining
and have no adjustment for multiple comparisons.

## Verification and next action

Two clean exports of `d150358b` reproduced the original E418 nested
rank fits, held forecasts and decisions and gave identical result,
receipt and prediction hashes. Five synthetic tests passed per run.
Runs took 135.72 and 134.57 seconds on one logical CPU. Four JSON
records total 401,347 bytes. Each 2,452,662-byte prediction cache
is under ignored `research/runs/E429/e7f9c6770c2646918cca33fb857e43ec`.
See [reproduction](plan.md#reproduction). No new games, searches,
evaluation month or production changes.

Stop changing aggregate beginner weights. Requiring agreement from
the two timed models alone would retain 160 harmful cuts. Use the
saved decisions to check how much of the beginner gain and the
intermediate harm are shared even when every fit agrees. Bound the
benefit of abstention before training another decision model.
