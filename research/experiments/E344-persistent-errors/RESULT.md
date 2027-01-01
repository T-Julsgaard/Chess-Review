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

## July independent player check

[Main](test.json) · [Replay](test-replay.json) · [Results](test-results.json) · [Interactive comparison](report.html)

The locked primary retained both beginner gains on new players but
failed the same protections. The 8,000 natural histories have unit
weights. Exclude the 15 extra beginners here. The target is the
first pregame rating. This is a new-player test within historical
Lichess blitz games, without human performance labels.

| Band | Players | Current SF19 | B | Adjusted | Gain vs B and 95% interval | Displayed B → adjusted | Further cuts raw / displayed |
|---|---:|---:|---:|---:|---:|---:|---:|
| Below 800 | 121 | 455.1 | 390.2 | 265.0 | +125.2 [113.1, 136.9] | 390.8 → 264.1 | 0 / 0 |
| 800–999 | 418 | 392.8 | 287.1 | 213.2 | +73.9 [67.1, 80.6] | 286.5 → 214.2 | 3 / 7 |
| 1000–1399 | 2,561 | 268.5 | 168.5 | 170.0 | −1.6 [−4.4, 1.2] | 168.8 → 170.4 | 344 / 335 |
| 1400–1799 | 3,062 | 158.9 | 128.5 | 147.2 | −18.7 [−21.3, −16.0] | 128.9 → 147.7 | 421 / 339 |
| 1800–1999 | 1,039 | 195.4 | 228.5 | 166.5 | +62.0 [54.7, 67.3] | 227.9 → 167.0 | 12 / 10 |
| Below 2000 | 7,201 | 221.7 | 170.8 | 163.9 | +6.9 [5.1, 8.5] | 170.9 → 164.4 | 780 / 691 |

All three methods aggregate three games and use the same engine
observations. The current column averages the current Moves only
formula. The adjusted error at 1400–1799 is better than that
benchmark and worse than B. At 1000–1399 the estimated difference
from B is small and the interval includes zero. The preset check
required no point loss in either band.

Of 1,942 visible reductions in the full natural group, 692 pushed
a low or tied estimate further down. The two middle bands account
for 674 of them. The 781 raw further cuts averaged 72 points, and
the visible ones averaged 89. Absolute error increased by at least
100 for 742 raw and 1,072 displayed estimates. Targeted extra
beginners contributed no further cuts. Including them gives error
267.2 below 800 against B's 394.3.

Compared to raw T, adding only persistence to get P saved −0.1
points below 2000 [−0.4, 0.2]. None of the 14 locked correction
variants protected all bands while retaining the required gains.
A separate [June feasibility audit](../E347-safe-capacity/RESULT.md)
explains why this family fails. The next development studies test
[particular shifts](../E345-action-values/plan.md) and
[conditional choices](../E346-choice-habits/plan.md). Do not use
these July outcomes to fit or select another model.

The E336 holdout extraction at `e9b44b40` agreed on all 8,015
histories. E344 test runs at `7f72e823` matched receipts, code,
artifact hashes and aggregate bytes in 62 and 64 seconds. Use
D001 D002 training and test preflights and the pinned E281 source.
[replay.ps1](replay.ps1) runs each stage in a fresh committed export
with `-Task train` or `-Task test`. Run `node research/experiments/E344-persistent-errors/report.mjs`
from the repository root to verify the offline report.
