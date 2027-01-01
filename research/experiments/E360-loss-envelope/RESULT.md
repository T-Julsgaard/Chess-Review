# E360 · Partial repair of a response to the second-largest loss

2027-01-01 · [Protocol](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Keep the control.** The smallest upward adjustment that makes
E315 nonincreasing in the second-largest WDL loss repaired 12
visible reversals and introduced one. All four severe visible
declines disappeared. The reduction fell short of half, and
beginners already overestimated by E315 saw errors increase.

## What happens when one decision improves?

Use 2,068 eligible June games below 2000. Hold the positions fixed
and replace the most costly decision with a top score. The adjusted
predictor is monotone in just one feature. A single better move can
change several features, so the complete score can still fall.

| Scale | E315 falls | Fixed | New | Falls after repair | Falls of at least 100 after repair |
|---|---:|---:|---:|---:|---:|
| Raw | 104 | 23 | 0 | 81 | 0 |
| Displayed | 25 | 12 | 1 | 14 | 0 |

Visible increases rose from 1,521 to 1,551. The weighted decline
rate fell by 0.99 percentage points raw [0.57, 1.46] and 0.46 on
screen [0.15, 0.82]. The diagnostic midpoint repaired 19 visible
declines but introduced 14, leaving 20. It also further lowered
370 already-low or tied displayed estimates on unchanged games
below 2000. The upward-only rule cannot make that kind of cut.

## Error on unchanged games

All 2,133 players below 2000 contribute, including those with no
qualifying change. An increase can still hurt a player whose estimated
rating was already high or when it crosses too far. Of 162 raw
increases in this group, 88 started at or above the observed target
and 90 increased absolute error. On display, 30 of 62 increases
hurt and five added at least 100 points of error.

| Group | E315 raw MAE | Adjusted raw MAE | Gain and 95% interval |
|---|---:|---:|---:|
| Below 800 | 413.59 | 416.01 | −2.41 [−6.14, 0.00] |
| 800–999 | 292.34 | 294.09 | −1.76 [−2.89, −0.79] |
| 1000–1399 | 196.04 | 196.10 | −0.07 [−0.74, 0.61] |
| 1400–1799 | 178.64 | 178.24 | +0.40 [−0.20, 1.03] |
| 1800–1999 | 236.23 | 235.78 | +0.44 [0.13, 0.85] |
| Below 2000 | 200.63 | 200.49 | +0.14 [−0.24, 0.49] |

Errors compare with first recorded blitz rating. The estimates
restore June sampling weights. Descriptive intervals use 5,000
paired fixed-mix draws. Repeated development use and artificial
feature combinations limit generalization. Repairing this feature
alone cannot justify replacing the one-game estimator.

At `d639702f` the two runs took 58 and 49 seconds. They matched the
complete E348 aggregate, inputs and new results. There were ten
distinct interval endpoints including 1. No new engine searches
or production changes.
