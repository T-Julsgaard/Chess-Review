# E344 · Repeated mistakes across three games

2027-01-01 · [Plan](plan.md) · [Feature definitions](features.md) · [June results](train-results.json)

**Retain the E315 research control.** The primary adjustment passed
both beginner retention checks in June. It failed both intermediate
bands and lowered hundreds of estimates already at or below target.
The choice was locked in [the June fit](train.json) and its
[reproduction](train-replay.json) before any July evaluation.
No production scoring changed.

## June calibration

Fit on 10,445 June histories. For each of 2,317 other players use
three games and compare with the first recorded Lichess blitz rating.
For the adjustment, estimate the amount to move toward the new model
on four folds and evaluate on the fifth. Rotate through all five.
B averages E315 over three games. The new estimate uses tactical
and repeated mistake features, mixed population and rating-band
weights and a penalty for further lowering a low estimate.
Weight errors back to the June frame. Counts are sampled people.

| Band | Players | B error | Adjusted error | Gain and 95% interval | Displayed error before → after | Further cuts raw / displayed |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 45 | 395.3 | 274.3 | +121.0 [102.0, 141.1] | 393.0 → 273.9 | 0 / 0 |
| 800–999 | 322 | 294.6 | 218.4 | +76.2 [68.9, 83.7] | 294.8 → 218.9 | 2 / 4 |
| 1000–1399 | 750 | 161.1 | 164.8 | −3.7 [−8.7, 1.4] | 162.1 → 165.6 | 98 / 90 |
| 1400–1799 | 750 | 138.5 | 151.2 | −12.7 [−18.0, −7.6] | 138.7 → 151.7 | 111 / 90 |
| 1800–1999 | 266 | 225.0 | 160.7 | +64.3 [54.7, 73.9] | 226.0 → 161.4 | 3 / 3 |
| Below 2000 | 2,133 | 169.1 | 161.1 | +7.9 [4.6, 11.2] | 169.7 → 161.8 | 214 / 187 |

Error is mean absolute error in points. Gains use unrounded numbers.
The 5,000 paired draws keep the rating mix fixed and omit uncertainty
from training the folds. A further cut lowers an estimate that was
already low or tied on that scale. Of the 852 raw reductions, 214
did this, averaging another 65 points. On the 50-point grid this
happened on 187 of 724 reductions, averaging another 90 points.
The two middle bands accounted for 180 of those 187 cases.

## Which change mattered?

Below 2000, the unchanged residual fit R scored 160.7, additional
tactical features T scored 160.1, and adding repeat patterns P scored
160.3. The last step alone saved −0.2 points [−0.8, 0.4].
The large beginner improvement over B cannot be attributed to
recurring errors. Even after adjustment, the estimates averaged
273 points high below 800 and 208 points high at 800–999.
No rule met both retention and protected error checks, even before
the further-cut veto. General errors and tails moved in different
directions. Treat strength estimation separately from recognizing a
single exceptional performance.

The two June runs at `de8178d6` took 77 and 80 seconds. Both reproduced
all model and result hashes using D001 D002 training permission,
D025 features and the frozen prior fits. The June decision and full
coefficients were committed at `5040ff09`.
