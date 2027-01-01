# E362 · Adaptive training shifts the tradeoff

2027-01-01 · [Protocol](plan.md) · [Aggregate](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Models](models.json.gz)

**Keep the three-game E315 average B as the research control.**
The adaptive fit met both beginner targets and beat fixed weights
by 3.16 points below 2000 [1.74, 4.53]. It lost to E344 P by 4.17
[1.83, 6.47] there. Both intermediate groups lost against B before
and after rounding. Among 1,500 intermediate players, 246 of the 521
visible cuts lowered an estimate already at or below the rounded
target. The corresponding unrounded counts were 324 of 784.

## Results on June calibration players

Mean absolute error in rating points. SF19 uses the current Moves
only formula averaged over the same games. B is the research baseline.
Positive gains favor adaptive over B. Brackets show paired bootstrap
limits. The last column counts observed players on the 50-point grid,
including ties with the target before the cut.

| Band | Players | SF19 | B | Fixed | Adaptive | Gain over B | Further cuts / cuts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Below 800 | 45 | 451.46 | 395.32 | 253.22 | 266.98 | 128.34 [116.83, 138.86] | 0 / 44 |
| 800–999 | 322 | 404.19 | 294.61 | 213.84 | 223.43 | 71.18 [65.54, 76.77] | 5 / 282 |
| 1000–1399 | 750 | 256.45 | 161.07 | 170.59 | 164.50 | −3.43 [−7.32, 0.44] | 134 / 403 |
| 1400–1799 | 750 | 164.46 | 138.50 | 163.19 | 150.25 | −11.75 [−14.97, −8.64] | 112 / 118 |
| 1800–1999 | 266 | 190.28 | 225.05 | 157.62 | 182.64 | 42.41 [36.56, 47.86] | 6 / 6 |
| 2000–2499 | 184 | 288.72 | 357.08 | 233.23 | 275.53 | 81.55 [76.20, 86.92] | 0 / 0 |

Rounding raised intermediate error from 162.09 to 164.20 and
138.73 to 151.02 comparing B to adaptive. The combined training
weight on the two intermediate bands rose from 27.70% to 62.99%.
The penalty changed behavior, yet could not prevent individual
harm. The 1000–1399 interval includes zero. Its direction is uncertain
and does not establish safety. The 1400–1799 deterioration is clearer.

## Limits and replay

June training (10,445 histories) and calibration (2,317) were already
exposed. The comparison uses the original sampling weights for error
and paired intervals. The intervals condition on the trained models.
No holdout was opened. No new searches or runtime changes.

Both one-CPU exports of `0d47896c` reproduced E344 controls and
identical hashes of the model (`397b181e`) and output (`0933fef0`)
in 33.667 and 33.796 seconds. All five synthetic tests passed.
Follow the [reproduction commands](plan.md#reproduction) at that
revision. Stop tuning these weights on June. Check whether three
additional games on the same players offer extra information in
[E361](../E361-six-games/plan.md).
